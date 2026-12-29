  // The renderer samples world time. Scene motion continues to use its own frame delta.
  let environmentLight = { night: 0, tint: 0, dawn: false };
  let environmentAmbient = 0;
  let environmentSun = null;
  let environmentCalendar = null, environmentSeasons = null, environmentInterior = 0;
  let environmentFixture = null, environmentRoom = false;
  const environmentWeather = [];
  // Keep flake placement independent of rolls for catches, combat and loot.
  let flakeSerial=0;
  function fillSnowfall(cap) {
    const entering=!parts.length||parts[0].fx!=='snow';
    if(entering)parts.length=0;
    if(parts.length>cap)parts.length=cap;
    while(parts.length<cap){
      const i=++flakeSerial;
      parts.push({fx:'snow',x:((i*.754877666)%1)*vw,
        y:entering?(parts.length+.5)*vh/cap:-3,
        l:1,s:(i*.569840291)%1});
    }
  }
  function environmentPhaseStart(day, phase) {
    if (environmentFixture) return day * 5_400_000 + environmentFixture.boundaries[phase];
    return WorldCalendar.phaseStart(day, phase);
  }
  function environmentReadWeather(region,x,y) {
    return environmentFixture ? environmentFixture.weather[region] : host.weather?.(region,x,y);
  }
  const environmentEmitters = [];
  const warmLight = [255, 189, 105];
  let environmentPhaseOverride = null, environmentSolar = null;
  const environmentFootprints = [];
  let environmentSnow = [];
  let environmentSnowTime = -1, environmentX, environmentY, environmentRegion;
  const environmentRegionalSeasons = [];
  function environmentSeasonsAt(region) {
    if (!environmentCalendar) return null;
    return environmentRegionalSeasons[region] ??= SeasonalEnvironment.seasons(environmentCalendar,region);
  }
  const environmentFoliage = new Map();
  const environmentFoliageBudget = 4 * 1024 * 1024;
  let environmentFoliageBytes = 0, environmentFoliageBuilds = 0;

  function environmentSnapshot() {
    if (environmentFixture) return environmentFixture.calendar;
    if (!host.calendar || typeof WorldCalendar === 'undefined') return null;
    return host.calendar() ?? WorldCalendar.snapshot(null);
  }
  function environmentExposure() {
    if (map !== world) return map.ship ? 0 : 1;
    if (P.venueFloor || estateInteriorState() || environmentRoom) return 1;
    return 0;
  }
  function environmentFrame(dt) {
    environmentFoliageBuilds = 0;
    environmentCalendar = environmentSnapshot();
    if (!environmentCalendar || environmentCalendar.elapsedMs !== environmentSnowTime ||
        P.x!==environmentX || P.y!==environmentY || curReg!==environmentRegion) {
      environmentX=P.x; environmentY=P.y; environmentRegion=curReg;
      environmentRegionalSeasons.length=0;
      environmentSnowTime = environmentCalendar?.elapsedMs ?? -1;
      environmentWeather.length = 0;
      environmentSnow.length = 0;
      environmentSeasons = environmentSeasonsAt(curReg);
    }
    const day = environmentCalendar?.absoluteDay;
    const cacheKey = environmentCalendar ? day + '/' + environmentCalendar.phase : null;
    if (cacheKey !== environmentSolar?.key) {
      const phase = environmentCalendar?.phase;
      environmentSolar = { key: cacheKey };
      if (environmentCalendar && phase !== 'night') {
        environmentSolar.sunrise = environmentPhaseStart(day, 'day');
        environmentSolar.sunset = environmentPhaseStart(day, 'dusk');
      }
      if (phase === 'dawn' || phase === 'dusk') {
        const start = environmentPhaseStart(day, phase);
        environmentSolar.start = start;
        environmentSolar.end = phase === 'dawn' ? environmentSolar.sunrise : start + 600_000;
      }
    }
    const override = environmentPhaseOverride;
    if (environmentCalendar && override === null) {
      const solar = environmentSolar;
      environmentLight = SeasonalEnvironment.daylight(environmentCalendar,
        (_day, phase) => phase === 'day' ? solar.end : solar.start);
    } else {
      const time = override ?? clock;
      environmentLight = {
        night: Math.max(0, Math.cos((time - .78) * 6.283) - .1),
        tint: Math.max(0, 1 - Math.abs(time - .58) * 9), dawn: false
      };
    }
    const target = environmentExposure();
    environmentInterior += (target - environmentInterior) * Math.min(1, dt * 8);
    environmentSun = map === world && environmentCalendar && override === null && environmentLight.night < 1
      ? SeasonalEnvironment.sunlight(environmentCalendar.elapsedMs, environmentSolar.sunrise, environmentSolar.sunset,
        environmentLight.night, environmentInterior, environmentAt(curReg)) : null;
    environmentLight.night *= 1 - environmentInterior;
    environmentLight.tint *= 1 - environmentInterior;
    environmentEmitters.length = 0;
    if (environmentCalendar && map === world && target === 0 && !P.boatId &&
        !P.mount && !host.mounted?.() && !P.swim && P.moving &&
        environmentSnowAt(curReg) > .26 && hash(P.x, P.y, 1534) < environmentSnowAt(curReg) * .62) {
      const last = environmentFootprints.at(-1);
      if (!last || Math.hypot(last.x - P.fx, last.y - P.fy) > .7) {
        environmentFootprints.push({x:P.fx, y:P.fy, age:0});
        if (environmentFootprints.length > 12) environmentFootprints.shift();
      }
    }
    for (const print of environmentFootprints) print.age += dt;
    while (environmentFootprints[0]?.age >= 5) environmentFootprints.shift();
  }
  function environmentAt(region) {
    return environmentWeather[region] ??= environmentReadWeather(region) ?? { kind: 'clear', intensity: 0 };
  }
  function environmentSnowAt(region) {
    if (!environmentCalendar) return 0;
    return environmentSnow[region] ??= SeasonalEnvironment.snow(
      environmentCalendar, environmentAt(region), region, environmentPhaseStart, environmentSeasonsAt(region));
  }
  function clearEnvironment() {
    environmentRoom = false;
    environmentInterior = environmentExposure();
    environmentPhaseOverride = null;
    environmentSolar = environmentSun = null;
    environmentFootprints.length = 0;
    environmentSnowTime = -1;
    environmentRegionalSeasons.length=0;
    environmentEmitters.length = 0;
    environmentWeather.length = 0;
    environmentSnow.length = 0;
  }
  function environmentLightAt(x, y, elevation, radius, color = warmLight, strength = 1) {
    if (strength <= 0 || radius <= 0 || environmentEmitters.length >= 32) return;
    const [sx, sy] = sceneGroundPoint(x, y, elevation);
    environmentScreenLight(sx,sy,radius,color,strength);
  }
  function environmentScreenLight(sx,sy,radius,color,strength) {
    if(strength<=0||radius<=0||environmentEmitters.length>=32)return;
    if (sx < -radius || sy < -radius || sx > vw + radius || sy > vh + radius) return;
    environmentEmitters.push({ x: sx, y: sy, radius, color, strength: Math.min(1, strength) });
  }
  function environmentWeatherStep(dt, bio, northern) {
    const calendar = environmentSnapshot();
    const outside = !environmentExposure();
    const weather = calendar && outside ? environmentReadWeather(curReg) ?? {kind:'clear',intensity:0} : null;
    const reduced = SeasonalEnvironment.settings().reducedEffects;
    const kind = weather?.kind;
    const fx = weather ? ({ ash: 'ember', wind: 'mote' }[kind] ?? kind) : bio.fx;
    const amount = northern ? northern.snow + northern.mote : 1;
    const spawn = !outside && calendar ? null :
      weather ? (['rain', 'snow', 'mist', 'ember', 'mote'].includes(fx) ? fx : null) :
      northern ? (amount && Math.random() * amount < northern.snow ? 'snow' : 'mote') : fx;
    const cap = reduced ? 0 : weather ? Math.round((spawn === 'rain' ? 70 : 34) * weather.intensity) :
      northern ? Math.round(34 * Math.min(1, amount)) : fx === 'rain' ? 70 : 34;
    if (!cap) { parts.length = 0; return; }
    // A traveler can arrive in the middle of a storm. Space the first
    // flakes through the view, then let replacements enter from above.
    if(weather && spawn==='snow'){
      const area=Math.max(.8,Math.min(1.55,Math.sqrt(vw*vh/65000)));
      fillSnowfall(Math.min(52,Math.round((16+weather.intensity*36)*area)));
    }else if (spawn && parts.length < cap && (!weather || Math.random() < dt * 32))
      parts.push({ fx: spawn, x: Math.random() * vw,
        y: spawn === 'ember' ? vh : spawn === 'rain' || spawn === 'snow' ? -4 : Math.random() * vh,
        l: 1, s: Math.random() });
    let alive = 0;
    for (const p of parts) {
      if (p.fx !== spawn && weather) p.l -= dt * 3;
      if (p.fx === 'rain') { p.y += 260 * dt; p.x -= (16+48*(weather?.wind??.5)) * dt; }
      else if (p.fx === 'snow') { p.y += (18 + p.s * 16) * dt; p.x += Math.sin(p.y / 14 + p.s * 9) * 12 * dt; }
      else if (p.fx === 'ember') { p.y -= (20 + p.s * 26) * dt; p.l -= dt * .35; }
      else { p.x += (p.fx === 'mist' ? 8 : 3) * dt; p.y -= 4 * dt; p.l -= dt * .2; }
      if (p.y < vh + 6 && p.y > -8 && p.x > -8 && p.x < vw + 16 && p.l > 0) parts[alive++] = p;
    }
    parts.length = alive;
  }
  function paintEnvironmentFootprints(g, left, top) {
    for (const {x,y,age} of environmentFootprints) {
      g.fillStyle = `rgba(93,122,134,${.32*(1-age/5)})`;
      g.fillRect((x+.44)*T-left,(y+.53)*T-top,2,1);
      g.fillRect((x+.57)*T-left,(y+.67)*T-top,2,1);
    }
  }
  function paintEnvironmentWeather(g) {
    if (environmentCalendar && environmentInterior > .6) return;
    const weather = environmentCalendar && environmentAt(curReg);
    if (weather?.intensity>0 && (weather.kind==='mist'||weather.kind==='rain'||weather.kind==='cloud'||weather.kind==='ash')){
      const color=weather.kind==='ash'?'91,75,70':weather.kind==='mist'?'166,181,176':'122,144,156';
      const intensity=weather.intensity*(1-environmentInterior)*(weather.kind==='mist'?.16:.075);
      g.fillStyle=`rgba(${color},${intensity})`;
      g.fillRect(0,0,vw,vh);
    }
    if (SeasonalEnvironment.settings().reducedEffects) return;
    if (environmentCalendar && map === world && environmentLight.night > .3 &&
        environmentSeasons.summer + environmentSeasons.spring > .6 &&
        (curReg === 2 || curReg === 4 || curReg === 8) &&
        environmentAt(curReg).kind === 'clear') {
      const tileX = Math.floor(P.fx / 8) * 8, tileY = Math.floor(P.fy / 8) * 8;
      const time = performance.now() / 1000;
      for (let i = 0; i < 6; i++) {
        const x = tileX + hash(tileX + i,tileY,1997)*16-4;
        const y = tileY + hash(tileX,tileY + i,1964)*16-4;
        const tile = Math.floor(y)*map.w + Math.floor(x);
        if (map.t[tile] > 1 || WaterDepth.surfaceWater(map,tile)) continue;
        const pulse = .28 + Math.max(0,Math.sin(time * 2 + i * 3.1)) * .52;
        const [u,v] = sceneGroundPoint(x + Math.sin(time+i)*.42,y, .35 + Math.cos(time+i)*.12);
        g.fillStyle = `rgba(220,230,148,${pulse})`;
        g.fillRect(u+(tallyView?.screen?.logicalX??0),v+(tallyView?.screen?.logicalY??0),1.4,1.4);
      }
    }
    for (const p of parts) {
      const fx = p.fx;
      if(fx==='snow'){
        const x=p.x|0,y=p.y|0;
        if(p.s>.72){
          g.fillStyle='rgba(220,238,255,.48)';
          g.fillRect(x-1,y,3,1);
          g.fillRect(x,y-1,1,3);
        }
        g.fillStyle=p.s<.3?'rgba(224,239,253,.67)':'rgba(252,254,255,.96)';
        g.fillRect(x,y,1,1);
        continue;
      }
      g.fillStyle = fx === 'rain' ? 'rgba(170,200,210,.4)' :
        fx === 'ember' ? `rgba(255,${120 + p.s * 80 | 0},40,${p.l})` :
        `rgba(200,207,219,${p.l * (fx === 'mist' ? .09 : .45)})`;
      g.fillRect(p.x | 0, p.y | 0, fx === 'mist' ? 13 : 1, fx === 'rain' ? 4 : 1);
    }
  }
  function paintEnvironmentLight(g, visible, now, ox0, oy0, view) {
    const prefs = SeasonalEnvironment.settings();
    const { night, tint, dawn } = environmentLight;
    const ambient = Math.min(.86, Math.max(
      night * (prefs.brighterNights ? .15 : environmentCalendar ? .38 : .20),
      ambNow * (1 - (map === world ? environmentInterior * .65 : 0))));
    environmentAmbient = ambient;
    const warmth = environmentSun?.warmth || 0;
    if (warmth + tint*.11 > .001) {
      const early = environmentSun ? environmentSun.morning : dawn;
      g.fillStyle = `rgba(${early ? '246,167,104' : '216,120,53'},${warmth + tint * .11})`;
      g.fillRect(0, 0, vw, vh);
    }
    if (ambient <= .03) return;
    // Keep the normal bounded light buffer. Cull before building gradients.
    for (const l of map.lights) {
      if (l.x < view[0] - 10 || l.y < view[1] - 10 || l.x > view[2] + 10 || l.y > view[3] + 10) continue;
      const flicker = l.fl && !prefs.reducedEffects ? 1 + Math.sin(now / 90 + l.x) * .05 : 1;
      environmentLightAt(l.x, l.y, l.z ?? 0, l.r * flicker,
        l.c === 2 ? [255, 120, 40] : l.c === 3 ? [150, 110, 220] : [255,190,90], .85);
    }
    for (const l of visible) environmentLightAt(l.x, l.y, 0, l.r,
      l.c === 3 ? [150,110,220] : [255,120,40], .85);
    const [x, y] = tallyEffectPoint(P.fx, P.fy, 4, ox0, oy0);
    const lg = lightCv.getContext('2d');
    lg.globalCompositeOperation = 'source-over';
    lg.clearRect(0, 0, vw, vh);
    const tintColor = map.dungeon ? '4,4,8' : map.pal[curB].liquid === 'lava' ? '24,6,4' : '6,10,26';
    lg.fillStyle = `rgba(${tintColor},${ambient})`;
    lg.fillRect(0, 0, vw, vh);
    lg.globalCompositeOperation = 'destination-out';
    function gradient(context, x, y, radius, color, alpha) {
      const shade = context.createRadialGradient(x, y, 0, x, y, radius);
      shade.addColorStop(0, `rgba(${color},${alpha})`);
      shade.addColorStop(1, `rgba(${color},0)`);
      context.fillStyle = shade;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    // Keep the player's light off the terrain pixel grid, even when the camera looks ahead.
    gradient(lg, x - (tallyView?.snapX ?? 0), y - (tallyView?.snapY ?? 0), 58, '0,0,0', .92);
    for (const l of environmentEmitters) gradient(lg, l.x, l.y, l.radius, '0,0,0', l.strength);
    g.save();
    g.imageSmoothingEnabled = true;
    g.drawImage(lightCv, 0, 0);
    g.globalCompositeOperation = 'lighter';
    for (const l of environmentEmitters)
      gradient(g, l.x, l.y, l.radius * .7, l.color, l.strength * ambient * (map === world ? .41 : .34));
    g.restore();
  }

  function paintEnvironmentGround(g, m, x, y, tile, left, top) {
    const water = WaterDepth.surfaceWater(m, tile);
    const sx = x * T - left, sy = y * T - top;
    if (water) {
      if (typeof Hydrology === 'undefined' || Hydrology.iceAt(m, x + .5, y + .5) !== 'stable') return false;
      const fleck = hash(x, y, 1508);
      g.fillStyle = '#a3bcc6';
      g.fillRect(sx, sy, T, T);
      g.fillStyle = fleck < .5 ? '#bed2d7' : '#839fae';
      g.fillRect(sx + 2 + fleck * 5, sy + 4 + fleck * 5, 5, 1);
      return true;
    }
    if (!environmentSeasons) return false;
    const kind = m.gk[tile];
    if (m.t[tile] > 1 && kind !== 3 || kind === 7) return false;
    const region = m.reg[tile] || 1;
    const local = hash(x, y, 1534);
    const terrain = kind === 3 ? 1 : kind === 2 ? .62 : .8;
    const snow = environmentSnowAt(region) * terrain;
    const {winter,autumn,spring} = environmentSeasonsAt(region);
    // Let lowland soil lose its summer green even on a clear winter day.
    // Preserve the painted texture, routes, cropland and permanent rock.
    if(kind<3&&(snow>.05||winter>.12||autumn>.16)){
      const alpha=g.globalAlpha;
      g.fillStyle=snow>.05?'#dce3e4':'#ad8348';
      g.globalAlpha=alpha*(snow>.05?.48*snow:region===5?0:.12*autumn+.15*winter);
      g.fillRect(sx,sy,T,T);
      g.globalAlpha=alpha;
    }
    if (snow > .03 && local < snow * .86) {
      // Keep thin deposits broken up, especially in the projected town view
      // where repeating large rectangles turn into a grid of bright diamonds.
      const drift = hash(x,y,1551), edge = hash(x,y,1552);
      const u = sx + 2 + drift*6, v = sy + 2 + edge*5;
      g.fillStyle = snow < .3 ? 'rgba(209,227,230,.24)' : 'rgba(209,227,230,.44)';
      g.fillRect(u, v, 2+edge*3, 1.5);
      g.fillRect(u+2, v+1.4, 1+drift*3, 1.5);
      g.fillRect(u-1.5, v+3+edge, 1.5, 1);
      if (snow > .3) {
        g.fillRect(u-1, v-1, 3+drift, 2.5);
        g.fillRect(u+1, v+3, 3+edge, 2);
      }
    } else if (region !== 5 && kind !== 3 && local < .055) {
      const shelter = kind === 2;
      if (winter > .4 && region !== 1) g.fillStyle = `rgba(207,217,204,${winter * .42})`;
      else if (autumn > .1) g.fillStyle = `rgba(173,104,50,${autumn * (shelter ? .8 : .45)})`;
      else if (spring > .1 && !shelter && region !== 7) g.fillStyle = `rgba(239,205,174,${spring * .76})`;
      else return false;
      g.fillRect(sx + 4, sy + 7, 2, 1.5);
      g.fillRect(sx + 9, sy + 3, 1.5, 1);
    }
    return false;
  }
  function dormantTreeWeight(plant) {
    if(plant.snag)return 1;
    if (!/^tree[0-7]$/.test(plant.key) ||
        plant.r===3 || plant.r===7 || plant.r===6 && plant.species===0) return 0;
    const seasons=plantSeasons(plant.region);
    if(!seasons)return 0;
    const {winter,spring}=seasons;
    const variation = Landscape.hash(plant.x,plant.y,1781) * .35;
    const retain=plant.r===8&&plant.species===0&&variation>.23?.09:0;
    return clamp((winter-variation)/.60+spring*variation*.55,0,1)*(1-retain);
  }
  function paintEnvironmentCanopy(g, im, plant, alpha) {
    const season=plantSeasons(plant.region);
    const tree=/^tree[0-7]$/.test(plant.key);
    if (!season || plant.snag || plant.r===6&&(tree&&plant.species===0||plant.slot===0) ||
        !tree&&plant.slot===undefined)return;
    const {spring,summer,autumn,winter}=season;
    const evergreen=tree&&(plant.r===7||plant.r===3)||plant.slot===0&&(plant.r===7||plant.r===8);
    const offset=tree?Landscape.hash(plant.x,plant.y,1778)*.3:0;
    if(tree||plant.slot<4){
      paintVariant('spring',spring*(tree?1:.6));
      if(!evergreen){
        const turning=clamp((autumn-offset)/(.99-offset),0,1);
        paintVariant(plant.grass?'straw':'autumn',turning);
        if(!tree)paintVariant('straw',winter);
      }
    }
    if(im.seasonPaint){
      if(plant.r===7)paintVariant('paint',environmentSnowAt(plant.region));
      else if(tree&&plant.r===8)paintVariant('paint',autumn);
      else if(tree||plant.r===2){
        // The red dots in the original painting belong to late fruit only.
        const day=environmentCalendar.elapsedMs/5_400_000%10;
        const ripeness=clamp((day-4-offset*5)/3,0,1);
        paintVariant('ripe',autumn*.85+summer*(day<3&&autumn?1:ripeness));
      }else paintVariant('paint',summer+.72*spring);
    }
    function paintVariant(mode, weight) {
      if (weight < .005) return;
      const image = mode==='paint'?im.seasonPaint:environmentCanopy(im,mode,plant);
      if (!image) return;
      g.globalAlpha = alpha * weight;
      g.drawImage(image,0,0,plant.w,plant.h);
    }
  }
  // Use the registered coastal birch cuts when a tree's summer paint hides its limbs.
  // Keep the host tree's painted roots and use the shape of its crown for the borrowed cut.
  const winterCrownProfiles = [
    null,[1.08,.91],[1.14,.85],null,[1.20,.77],[.99,.92],[.79,1],null,[1.08,.92]
  ];
  function paintBorrowedBark(g,im,plant) {
    const age=Number(plant.key.at(-1))%4;
    const donor=landscapePiece(1,'tree'+(4+age));
    if(!donor)return false;
    for(const piece of [donor,age===2?null:landscapePiece(1,'tree6')]){
      if(!piece)continue;
      const sample=piece.c,w=sample.width,h=sample.height;
      const raw=mk(w,h), context=raw.getContext('2d',{willReadFrequently:true});
      const anchor={r:1,species:1,flip:false,w:lw(sample),h:lh(sample),originX:piece.ax,originY:piece.ay};
      if(!paintRegisteredBark(context,sample,anchor))continue;
      const pixels=context.getImageData(0,0,w,h), data=pixels.data;
      const donorRoot=piece.ay*h/anchor.h;
      const pale=plant.r===6||plant.r===1&&plant.species===1;
      for(let i=0;i<data.length;i+=4){
        if(!data[i+3])continue;
        const original=data[i]*.31+data[i+1]*.52+data[i+2]*.17;
        if(!pale){
          data[i]=26+original*.55;
          data[i+1]=18+original*.45;
          data[i+2]=13+original*.37;
        }
        // The source ground-contact art supplies this part of the assembled tree.
        const y=Math.floor(i/4/w);
        if(y>donorRoot*.88)data[i+3]*=clamp((donorRoot-y)/(donorRoot*.12),0,1);
      }
      context.putImageData(pixels,0,0);
      const {width:width,height:height}=im;
      const x=(plant.flip?plant.w-plant.originX:plant.originX)*width/plant.w;
      const y=plant.originY*height/plant.h;
      const [spread,rise]=winterCrownProfiles[plant.r];
      const scaleX=width/w*spread,scaleY=y/donorRoot*rise;
      g.save();g.imageSmoothingEnabled=true;
      g.drawImage(raw,x-piece.ax*w/anchor.w*scaleX,y-donorRoot*scaleY,w*scaleX,h*scaleY);
      g.restore();
      const root=Math.floor(y*.91);
      if(root>=0&&root<height)g.drawImage(im,0,root,width,height-root,0,root,width,height-root);
      return true;
    }
    return false;
  }
  function paintRegisteredBark(g,im,plant) {
    const {width:w,height:h}=im;
    const rootY=Math.floor(plant.originY*h/plant.h);
    const rootX=Math.round((plant.flip?plant.w-plant.originX:plant.originX)*w/plant.w);
    const original=plant.r===8&&plant.species===0?im:im.seasonPaint||im;
    const source=original.getContext('2d').getImageData(0,0,w,h);
    const pixels=source.data, state=new Uint8Array(w*h), queue=new Int32Array(w*h);
    const pale=plant.r===6||plant.r===1&&plant.species===1;
    for(let i=0;i<state.length;i++){
      const p=i*4,r=pixels[p],green=pixels[p+1],b=pixels[p+2];
      const bark=r-green>Math.max(2,(green-b)*.30)&&r<green*1.85 ||
        pale&&r>=green-3&&Math.max(r,green,b)-Math.min(r,green,b)<29;
      if(pixels[p+3]>=48&&bark&&green>28)state[i]=1;
    }
    let count=0, highest=rootY;
    function add(x,y){
      if(x<0||x>=w||y<0||y>=h)return;
      const i=y*w+x;
      if(state[i]!==1)return;
      state[i]=2;
      queue[count++]=i;
      highest=Math.min(highest,y);
    }
    for(let y=Math.floor(rootY*.83);y<=rootY;y++)
      for(let x=rootX-Math.ceil(w*.11);x<=rootX+Math.ceil(w*.11);x++)add(x,y);
    for(let i=0;i<count;i++){
      const cell=queue[i],x=cell%w,y=Math.floor(cell/w);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)add(x+dx,y+dy);
    }
    // Borrow a registered bare crown when paint conceals this source branch structure.
    if(highest>rootY*.68||count<state.length*.009||count>state.length*.28)return false;
    for(let i=0;i<state.length;i++){
      if(state[i]!==2&&(Math.floor(i/w)<rootY*.91||Math.abs(i%w-rootX)>w*.2))pixels[i*4+3]=0;
    }
    g.putImageData(source,0,0);
    // Carry the actual painted forks into the fine tracery of a bare crown.
    // Find the high points of connected bark in strips, never detached leaves.
    const gap=Math.max(6,Math.floor(w/14)),seed=plant.r*9+plant.species;
    g.save();g.lineCap='round';
    for(let left=0;left<w;left+=gap){
      let joint;
      for(let y=highest;!joint&&y<rootY*.68;y++)for(let x=left;x<Math.min(w,left+gap);x++){
        if(state[y*w+x]===2){joint=[x,y];break;}
      }
      if(!joint)continue;
      const [x,y]=joint;
      const paleBark=pale?'#b6a692':'#68523c';
      const willow=plant.r===2&&plant.species===0;
      const spread=plant.r===4?.28:plant.r===2?.21:.18;
      const dx=(x-rootX)*.4+(Landscape.hash(left,seed,1761)-.5)*w*spread;
      const dy=-Math.min(y*.44,h*(.1+.16*Landscape.hash(left,seed,1762)));
      function branch(a,b,u,v,size,n){
        const kink=Landscape.hash(a,b,n+seed)-.5;
        const endX=a+u,endY=b+v;
        if(endX<1||endY<1||endX>w-1||endY>h-1)return;
        g.beginPath();g.moveTo(a,b);g.lineTo(a+u*.4+v*kink*.43,b+v*.55);
        g.lineTo(endX,endY);g.lineWidth=size;g.strokeStyle='#392f24';g.stroke();
        if(!n)return;
        g.lineWidth=size*.45;g.strokeStyle=paleBark;g.stroke();
        branch(endX,endY,u*.55+v*kink*.36,v*.49,size*.58,n-1);
        branch(endX,endY,v*(kink<0?.44:-.44),v*(willow?-.75:.32),size*.42,n-1);
        if(n>1)branch(a+u*.4+v*kink*.43,b+v*.55,v*kink*.8,v*.41,size*.48,n-1);
      }
      branch(x,y,dx,dy,Math.max(1.6,w/89),3);
    }
    g.restore();
    return true;
  }
  function environmentCanopy(im, mode, plant) {
    // Two samples per logical pixel on mature crowns leave space for several
    // overlapping forest families during a transition within the same 4 MiB.
    const factor=plant&&im.width>=200?2/3:1;
    const width=Math.ceil(im.width*factor),height=Math.ceil(im.height*factor);
    const size = width * height * 4;
    if (size > environmentFoliageBudget) return null;
    let variants = environmentFoliage.get(im);
    if (variants) { environmentFoliage.delete(im); environmentFoliage.set(im, variants); }
    if (variants?.[mode]) return variants[mode];
    // Cold tree cuts are the expensive case after a seasonal change or camera move.
    // Keep visible sources while the next usable variant is built each frame.
    if (environmentFoliageBuilds) return null;
    environmentFoliageBuilds++;
    while (environmentFoliageBytes + size > environmentFoliageBudget) {
      const oldest = environmentFoliage.keys().next().value;
      for (const image of Object.values(environmentFoliage.get(oldest))) {
        environmentFoliageBytes -= image.width * image.height * 4;
      }
      if (oldest === im) variants = null;
      environmentFoliage.delete(oldest);
    }
    const image = mk(width,height), g = image.getContext('2d', { willReadFrequently: true });
    image.hr=im.hr;
    image.sm=im.sm;
    if(mode==='dormant'){
      const target=factor===1?g:mk(im.width,im.height).getContext('2d');
      if(!paintRegisteredBark(target,im,plant)&&!paintBorrowedBark(target,im,plant))return null;
      if(target!==g)g.drawImage(target.canvas,0,0,width,height);
    }else{
      g.drawImage(im,0,0,width,height);
      const frame = g.getImageData(0,0,width,height), p = frame.data;
      const color = { straw:[177,146,91], autumn:plant?.species?[189,144,60]:[175,103,50],
        spring:[154,176,101], dormantCrop:[145,123,89] }[mode];
      const blossoms=mode==='spring'&&im.seasonPaint&&plant.r!==7&&plant.r!==8;
      let original;
      if(blossoms||mode==='ripe'){
        g.clearRect(0,0,width,height);
        g.drawImage(im.seasonPaint,0,0,width,height);
        original=g.getImageData(0,0,width,height).data;
      }
      for (let i = 0; i < p.length; i += 4) {
        if(!p[i+3])continue;
        if(mode==='ripe'){
          if(original[i]-p[i]>18){
            p[i]=original[i];p[i+1]=original[i+1];p[i+2]=original[i+2];
          }else p[i+3]=0;
          continue;
        }
        if(original&&original[i]-p[i]>18){
          p[i]=236;p[i+1]=204;p[i+2]=187;continue;
        }
        const green = Math.max(0, Math.min(1, (p[i+1] - p[i+2] - 3) / 42)) *
          Math.max(0, Math.min(1, (p[i+1] - p[i] + 10) / 33));
        const light = p[i+1] / 138;
        for (let channel = 0; channel < 3; channel++)
          p[i+channel] += (color[channel] * light - p[i+channel]) * green;
      }
      g.putImageData(frame, 0, 0);
    }
    variants ||= {};
    variants[mode] = image;
    environmentFoliage.set(im, variants);
    environmentFoliageBytes += size;
    return image;
  }

  function environmentCropImage(e, image) {
    if (!environmentCalendar || e.kind!=='farmplot' || !e.crop || typeof FarmSeasons==='undefined') return image;
    const region=e.r||curReg;
    const conditions=FarmSeasons.conditions(e.crop,e,{calendar:environmentCalendar,region,weather:environmentReadWeather(region,e.x,e.y)});
    if (!conditions.dormant) return image;
    return environmentCanopy(image,'dormantCrop') || image;
  }
