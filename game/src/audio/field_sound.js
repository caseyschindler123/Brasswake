// Presentation only. A call belongs to a patch of habitat, never to a saved actor.
const FieldSound = (() => {
  const spring = ['spring'], warm = ['spring','summer'], cold = ['autumn','winter'];
  const all = [...warm,...cold], morning = ['dawn','day'], edges = ['dawn','dusk'];
  const daylight = [...morning,'dusk'], late = ['dusk','night'];
  // Region, habitat, season and phase must all agree. Single flyovers and
  // alarm calls have longer rests than singing birds.
  const birds = [
    ['oystercatcher',[1],'shore',spring,morning],
    ['gull',[1],'shore',['summer'],daylight,100],
    ['curlew',[1],'shore',spring,morning,135],
    ['curlew_flight',[1],'shore',['autumn'],edges,150],
    ['reed_warbler',[2],'reeds',warm,morning],
    ['heron',[2,4],'water',['summer','autumn'],['dawn','night'],180],
    ['goose',[2,4],'water',cold,edges,195],
    ['lapwing',[2,4],'water',['autumn'],['night'],210],
    ['thrush',[3,6],'wood',warm,daylight],
    ['skylark',[3,4],'open',warm,morning],
    ['nightjar',[3],'edge',['summer'],late,100],
    ['woodpecker',[4],'wood',spring,morning,90],
    ['blackbird',[1,4,8],'wood',warm,edges],
    ['nightingale',[4],'thicket',spring,late,80],
    ['barn_owl',[4],'edge',cold,['night'],200],
    ['thermal_raven',[5],'lava',all,['day'],150],
    ['swallow',[5],'crag',['summer'],morning,125],
    ['redstart',[5],'crag',warm,morning],
    ['robin',[4,6,8],'wood',[...cold,'spring'],daylight],
    ['chaffinch',[3,6,8],'wood',warm,morning],
    ['tawny_owl',[6],'wood',cold,['night','dawn'],145],
    ['coal_tit',[6,7],'pine',spring,morning],
    ['coal_tit_winter',[6,7],'pine',['winter'],['day','dusk'],85],
    ['raven',[7],'crag',all,['day'],140],
    ['kite',[8],'open',warm,['day'],140],
    ['pigeon',[8],'town',all,['day'],85]
  ];
  const props = new WeakMap();
  function index(map) {
    if (props.has(map)) return props.get(map);
    const plants = new Map();
    for (const p of map.props || []) {
      const i = Math.round(p.y)*map.w + Math.round(p.x);
      if (p.kind === 'pi_reeds') plants.set(i,'reeds');
      if (/^tree[0-2]$/.test(p.kind)) plants.set(i,p.r===7?'pine':'leaves');
    }
    props.set(map,plants);
    return plants;
  }
  // Keep the nearest real source for direction. Only scan the audible square.
  function habitat(map,x,y,town,hydrology) {
    const h = {}, plants = index(map);
    function hear(kind,dx,dy,d) {
      if (!h[kind] || d < h[kind].d) h[kind]={x:x+dx,y:y+dy,d};
    }
    for (let v=Math.max(0,Math.ceil(y-9));v<=Math.min(y+9,map.h-1);v++) {
      for (let u=Math.max(0,Math.ceil(x-9));u<=Math.min(x+9,map.w-1);u++) {
        const dx=u-x,dy=v-y,d=dx*dx+dy*dy;
        if (d>=81) continue;
        const i=v*map.w+u, t=map.t[i], o=map.o[i];
        if (t===9) hear('crag',dx,dy,d);
        if (t===4 && hydrology.iceAt(map,u,v)!=='stable') {
          if (map.pal[map.b[i]]?.liquid==='lava') hear('lava',dx,dy,d);
          else {
            hear('water',dx,dy,d);
            if (!map.b[i] && !map.freshwater?.has(i)) hear('shore',dx,dy,d);
            if (map.b[i]===2 || plants.get(i)==='reeds') hear('reeds',dx,dy,d);
          }
        }
        if (map.estates?.treeClearance.has(i) || map.landscape?.buildingCells.has(i)) continue;
        const tree=o>0&&o<4 && map.landscape?.trees.get(i);
        const prop=plants.get(i);
        if (tree?.r===6 && !tree.species) continue; // Kell mushroom
        const kind=tree ? (tree.r===7 || tree.r===3 && tree.species===1 ? 'pine':'leaves') : prop;
        if (kind==='leaves'||kind==='pine') {
          hear(kind,dx,dy,d);
          hear('wood',dx,dy,d);
        }
      }
    }
    if (town) hear('town',0,0,0);
    else {
      const i=Math.round(y)*map.w+Math.round(x);
      if (map.t[i]<2 && map.b[i]!==9 && !map.fo?.[i] && (!h.wood || h.wood.d>9)) hear('open',0,0,0);
      if (h.wood && !map.fo?.[i]) h.edge=h.wood;
      if (h.wood && h.water) h.thicket=h.wood;
    }
    return h;
  }
  function falloff(distance) {
    const n=Math.min(1,Math.max(0,(9-distance)/8));
    return n*n*(3-2*n);
  }
  function weatherMix({h,weather,snow,season,time,region,shelter}) {
    const level=k=>h[k]?falloff(Math.sqrt(h[k].d)):0;
    const {kind,intensity}=weather;
    const foliage=season==='winter' ? 0 : season==='autumn' ? .52 : 1;
    const leaves=level('leaves')*foliage, pine=level('pine');
    const result={};
    if (kind==='rain') {
      const wet=level('water'), canopy=Math.max(leaves,pine)*(1-wet);
      result.rain=intensity*(1-wet-canopy);
      result.rain_leaves=intensity*canopy;
      result.rain_water=intensity*wet;
    }
    // A passing breeze is distinct from a forecast high wind.
    const pulse=Math.sin(time/8+region)*.45+Math.sin(time/21+region*2)*.55;
    const wind=kind==='wind'?intensity*(.85+.15*pulse):Math.max(0,pulse-.16)*.33;
    result.wind_leaves=leaves*wind;
    result.wind_reeds=level('reeds')*wind;
    result.wind_pines=pine*wind*(1-snow);
    result.wind_snow=pine*wind*snow;
    return Object.fromEntries(Object.entries(result).filter(([,v])=>v>.008)
      .sort((a,b)=>b[1]-a[1]).slice(0,3).map(([key,v])=>['field_'+key,v*(shelter ? .18 : 1)]));
  }
  function eligible(s) {
    if (s.shelter || s.weather.kind==='ash' || s.weather.intensity>=.5) return [];
    return birds.filter(([name,regions,key,seasons,phases])=>{
      if (!regions.includes(s.region)||!s.h[key]||s.h[key].d>64||
          !seasons.includes(s.season)||!phases.includes(s.phase)) return false;
      if (s.phase==='dawn' && s.light<.4 && ['chaffinch','woodpecker','coal_tit','reed_warbler'].includes(name)) return false;
      return !(name==='tawny_owl' && s.phase==='dawn' && s.light>.45);
    });
  }
  function calls(clips,random=Math.random) {
    let next=null, pending=null, previous=null;
    const rests=new Map(),takes=new Map(),phrases=new Map();
    for (const clip of Object.keys(clips)) {
      const match=/^field_(.+)_\d+$/.exec(clip);
      if (!match) continue;
      if (!phrases.has(match[1])) phrases.set(match[1],[]);
      phrases.get(match[1]).push(clip);
    }
    const pick=list=>list[Math.floor(random()*list.length)];
    function update(s,now,play) {
      if (!s) { pending=next=null; return; }
      if (next===null) next=now+5+random()*7;
      if (now<next) return;
      const options=eligible(s).filter(([id])=>(rests.get(id)||0)<=now);
      if (pending && (!options.includes(pending.row)||now>pending.until)) {
        pending=null; next=now+4; return;
      }
      if (!pending) {
        if (!options.length) { next=now+3+random()*4; return; }
        const others=options.filter(([id])=>id!==previous);
        const row=pick(others.length?others:options), id=row[0];
        // Reshuffle after exhausting the bag. Never repeat the last phrase
        // across the boundary if another take is available.
        const variants=phrases.get(id)||[];
        const recent=takes.get(id)||[];
        const exhausted=recent.length===variants.length;
        const skip=exhausted ? recent.slice(0,variants.length>1 ? 1 : 0) : recent;
        const clip=pick(variants.filter(k=>!skip.includes(k)));
        if (!clip) { next=now+5; return; }
        pending={row,clip,until:now+3,used:exhausted ? [] : recent};
      }
      const {row,clip,used}=pending, [id,,key,,,rest=38]=row;
      const point=s.h[key];
      const offset=point.d===0?(random()-.5)*9:0;
      if (!play(clip,{x:point.x+offset,y:point.y,id,level:.15+random()*.09})) return;
      previous=id;
      takes.set(id,[clip,...used]);
      rests.set(id,now+rest*(1+random()*.55));
      const gap={dawn:10,day:23,dusk:19,night:48}[s.phase];
      next=now+gap*(1+random())*(s.season==='winter'?1.65:1);
      pending=null;
    }
    return update;
  }
  return {habitat,weatherMix,eligible,calls,falloff,birds};
})();
if (typeof module!=='undefined') module.exports=FieldSound;
