  function placeKellArchive(m, reachable) {
    const reserved = new Set(m.doorApproaches);
    for (const prop of m.props) if (prop.r === 6) reserved.add(prop.y*m.w+prop.x);
    const clear = (x,y) => {
      const i = y*m.w+x;
      return reachable[i] && m.townPublic[i] === 6 && m.regionalGround.get(i) === 'walk' &&
        !m.regionalLanes.has(i) && !m.solid[i] && !m.occ.has(i) && !reserved.has(i) &&
        !m.blds.some(b => b.r === 6 && buildingContains(b,x,y));
    };
    function reserve(sx, sy, radius, cells = [[0,0]]) {
      const [ax,ay] = Geography.fromTownSurvey(6,sx,sy);
      for (let r=0;r<=radius;r++) for (let dy=-r;dy<=r;dy++) for (let dx=-r;dx<=r;dx++) {
        if (Math.max(Math.abs(dx),Math.abs(dy)) !== r) continue;
        const x=ax+dx,y=ay+dy,z=regionalCellGrade(m,x,y);
        if (!cells.every(([u,v]) => clear(x+u,y+v) && regionalCellGrade(m,x+u,y+v) === z)) continue;
        for (const [u,v] of cells) reserved.add((y+v)*m.w+x+u);
        return [x,y];
      }
    }
    const terrace = reserve(616,422,6);
    if (!terrace) return;
    function actor([x,y], name, job, extra) {
      return addEnt(m,{x,y,r:6,name,job,sub:job,kind:'folk',solid:0,
        spr:folkSprite(null,name+'-6'),...extra});
    }
    actor(terrace,'Nell Vesper','Archive mycologist',{kellArchive:true});
    const art = [];
    for (const [sx,sy,kind] of [[615,424,'mural'],[592,424,'textile'],[601,420,'violet'],[606,426,'amber']]) {
      const spot = reserve(sx,sy,7);
      if (spot) art.push({spot,kind});
    }

    // Use separate court and sheltered positions. The same residents move
    // between their daytime posts and the gathering, including on re-entry.
    const bays = [[0,0],[1,0],[2,0]];
    // Use the east court beside the lower walk. Leave the market west of
    // the gathering and keep the main road clear of lights and dressing.
    const courtSeats = [1,3,5];
    const court = reserve(625,437,3,Array.from({length:7},(_,x)=>[x,0]));
    const shelter = reserve(596,435,10,bays);
    const people = [];
    for (const [i,[key,name,job,sx,sy]] of [
      ['weaver','Mara Fen','Weaver',610,424],
      ['cutter','Evan Rook','Crystal cutter',618,436],
      ['apprentice','Kit Bell','Cutter’s apprentice',620,433]
    ].entries()) {
      const at = reserve(sx,sy,10);
      if (at) people.push({at,i,person:actor(at,name,job,{kellVoice:key})});
    }
    m.kellArchive = {terrace,art,court,courtSeats,shelter,people,mode:'day'};
  }

  function updateKellGathering(scene) {
    const {people,court,shelter} = scene;
    const phase = scene.visualConditions?.phase ?? host.calendar?.()?.phase ?? 'day';
    const evening = phase === 'dusk' || phase === 'night';
    const weather = evening ? scene.visualConditions?.weather ?? host.weather?.(6) : null;
    let mode = KellArchive.gathering(phase, weather);
    if (mode === 'court' && !court || mode === 'shelter' && !shelter) mode = 'day';
    if (scene.mode === mode) return;
    scene.mode = mode;
    for (const {at,i,person} of people) {
      const bay = mode === 'shelter' ? shelter : mode === 'court' ? court : null;
      const [x,y] = bay ? [bay[0]+(mode === 'court' ? scene.courtSeats[i] : i),bay[1]] : at;
      person.x = person.fx = x;
      person.y = person.fy = y;
      person.rendered = null;
    }
  }

  const kellDressingArt = new Map();
  function kellDecoration(kind, lit) {
    const key = kind + (lit ? '-lit' : '');
    if (kellDressingArt.has(key)) return kellDressingArt.get(key);
    const w = kind === 'roof' ? 70 : kind === 'music' ? 66 : 18;
    const h = kind === 'roof' ? 34 : kind === 'music' ? 20 : 26;
    const c = mk(w*K,h*K), g = c.getContext('2d');
    g.scale(K,K);
    function polygon(color, ...points) {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(...points[0]);
      for (const point of points.slice(1)) g.lineTo(...point);
      g.closePath();
      g.fill();
    }
    if (kind === 'mural' || kind === 'textile') {
      const textile = kind === 'textile';
      g.fillStyle = textile ? '#483052' : '#554b55';
      g.fillRect(1,2,16,23);
      g.strokeStyle = '#c09a76';
      g.strokeRect(2,4,14,18);
      for (let y=6;y<23;y+=4) for (const x of [3,15])
        polygon('#967099',[x-1,y],[x,y-1],[x+1,y],[x,y+1]);
      g.strokeStyle = '#eadcc5';
      g.lineWidth = .9;
      g.beginPath();
      g.moveTo(5,19);g.lineTo(6,15);g.lineTo(11,15);g.lineTo(12,11);
      g.lineTo(13.8,11);g.moveTo(11,15);g.lineTo(11,19);
      g.moveTo(12,11);g.lineTo(12,7);g.lineTo(10,6);
      g.moveTo(12,9);g.lineTo(14,7);
      g.stroke();
      polygon('#e4b469',[12,14],[13,12],[14,14],[14.7,15],[11.4,15]);
      g.fillStyle = '#423243';g.fillRect(2,0,14,2);
    } else if (kind === 'amber' || kind === 'violet') {
      const amber = kind === 'amber';
      const color = lit ? (amber ? '#ffc36d' : '#d899ff') : '#9e8d9f';
      polygon('#332a37',[4,22],[9,20],[14,22],[14,25],[9,26],[4,25]);
      polygon('#686271',[5,23],[9,21],[13,23],[9,24]);
      g.fillStyle = '#44404f';g.fillRect(8,10,2,13);
      g.fillStyle = '#938590';g.fillRect(8,13,1,8);
      polygon('#4d3d50',[2,6],[8,0],[15,5],[16,10],[9,16],[3,12]);
      polygon(color,[4,6],[8,2],[13,6],[14,10],[9,14],[5,11]);
      polygon(lit ? '#fff1d8' : '#b8a7bb',[4,6],[8,2],[8,8],[5,11]);
      polygon(amber ? '#ae592d' : '#78439b',[8,8],[13,6],[14,10],[9,14]);
      polygon(color,[8,8],[12,8],[10,12],[8,11]);
      g.fillStyle = '#514150';g.fillRect(6,14,6,2);
    } else if (kind === 'roof') {
      g.fillStyle = '#473b41';
      g.fillRect(7,11,2,22);g.fillRect(61,10,2,22);
      polygon('#705773',[1,12],[10,2],[67,1],[69,12],[12,16]);
      polygon('#463844',[1,12],[12,16],[69,12],[68,16],[12,19],[1,16]);
      for (let x=13;x<63;x+=7) polygon('#957386',[x,5],[x+2,5],[x-1,13],[x-3,13]);
    } else {
      // Woven cushions, a pear-shaped cittern and a laced frame drum.
      function cushion(x,y,colors) {
        const [edge,cloth,trim,thread] = colors;
        g.save();g.translate(x,y);
        polygon('#3c2a35',[0,9],[3,4],[17,4],[22,8],[20,12],[4,13]);
        polygon(edge,[0,8],[3,3],[17,3],[22,7],[20,11],[4,12]);
        polygon(cloth,[1,7],[5,2],[16,2],[21,6],[18,10],[5,10]);
        polygon(trim,[4,7],[7,3],[16,3],[19,6],[16,9],[7,9]);
        polygon(cloth,[6,7],[9,4],[15,4],[17,6],[15,8],[8,8]);
        polygon(thread,[9,6],[12,4.5],[15,6],[12,8]);
        g.fillStyle=thread;
        for(let i=5;i<18;i+=2)g.fillRect(i,10.8,.8,1.1);
        g.restore();
      }
      cushion(0,6,['#6d3f61','#9a5575','#e4a574','#f5cf9a']);
      cushion(33,8,['#343958','#535d7d','#b5a1bf','#e9c1a0']);
      g.save();g.translate(17,0);g.rotate(-.24);
      g.fillStyle='#3e271f';
      g.beginPath();g.ellipse(8,13,7,4.8,-.23,0,Math.PI*2);g.fill();
      g.fillStyle='#bd8852';
      g.beginPath();g.ellipse(8,12,6,3.8,-.23,0,Math.PI*2);g.fill();
      polygon('#d3a66f',[9,10],[24,7],[28,7],[28,9],[11,12]);
      g.fillStyle='#593527';g.fillRect(8,11,2,2);g.fillRect(4,12,1,2);
      g.strokeStyle='#f5d6aa';g.lineWidth=.33;
      for(let i=0;i<3;i++){
        g.beginPath();g.moveTo(5,12+i*.5);g.lineTo(27,7.5+i*.45);g.stroke();
      }
      g.restore();
      g.fillStyle='#714536';
      g.beginPath();g.ellipse(58,11,7,4,0,0,Math.PI*2);g.fill();
      g.fillStyle='#d8b483';
      g.beginPath();g.ellipse(58,9,7,4,0,0,Math.PI*2);g.fill();
      g.strokeStyle='#85583f';g.lineWidth=.6;
      g.beginPath();g.ellipse(58,9,5.7,3.1,0,0,Math.PI*2);g.stroke();
      g.strokeStyle='#ead0a7';g.beginPath();
      for(let i=0;i<5;i++){g.moveTo(53+i*2.3,11);g.lineTo(54+i*2.3,13.7);}
      g.stroke();
    }
    const image = {c,w,h};
    kellDressingArt.set(key,image);
    return image;
  }

  function kellArchiveLayers(list, lights, left, top, right, bottom, ox, oy) {
    const scene = map === world && map.kellArchive;
    if (!scene || Math.abs(P.x-scene.terrace[0]) > 70 || Math.abs(P.y-scene.terrace[1]) > 70) return;
    updateKellGathering(scene);
    const lit = scene.mode !== 'day';
    function place(spot,kind,{width,atY,atX,eveningLamp=false} = {}) {
      if (!spot) return;
      const [x,y] = spot;
      if (x<left-5 || x>right+5 || y<top-5 || y>bottom+5) return;
      const center = x+(atX ?? (kind === 'roof' || kind === 'music' ? 1.5 : .5));
      const foot = y+(atY ?? .6);
      const grade = regionalCellGrade(map,x,y);
      const image = kellDecoration(kind,lit);
      const w = width ?? image.w, h = image.h*w/image.w;
      if (tallyView) {
        const [sx,sy] = tallyView.project(center,foot,grade);
        list.push([center+foot+(kind === 'roof' ? 1.4 : 0),null,g =>
          g.drawImage(image.c,sx-w/2,sy-h,w,h)]);
      } else {
        const [sx,sy] = sceneGroundPoint(center,foot,grade);
        list.push([foot*T,image.c,sx+ox-w/2,sy+oy-h,false,w/image.w]);
      }
      if (lit && (kind === 'violet' || kind === 'amber')) {
        const violet = kind === 'violet';
        if (typeof environmentLightAt === 'function') {
          const night = typeof environmentLight === 'undefined' ? .5 : environmentLight.night;
          const strength = eveningLamp ? .6+.36*night : night;
          environmentLightAt(center,foot,grade+.3,eveningLamp ? 39 : 28,
            violet ? [181,87,255] : [255,174,73],strength);
        } else lights.push({x:center,y:foot,r:28,c:violet ? 3 : 0});
      }
    }
    for (const {spot,kind} of scene.art) place(spot,kind);
    place(scene.shelter,'roof');
    if (scene.mode === 'court') {
      const [x,y] = scene.court;
      place([x,y],'amber',{atX:.55,atY:.22,eveningLamp:true});
      place([x+6,y],'violet',{atX:.4,atY:.22,eveningLamp:true});
      place([x+2,y],'music',{atX:2.05,atY:.33,width:58});
    } else if (scene.mode === 'shelter') {
      place(scene.shelter,'music',{width:43,atY:.95});
    }
  }

  function kellGatheringMusic() {
    const scene = map === world && world.kellArchive;
    const bay = scene?.[scene.mode];
    return bay && Math.hypot(P.x-bay[0],P.y-bay[1]) < 7;
  }
