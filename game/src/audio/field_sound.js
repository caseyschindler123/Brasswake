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
    ['nightingale',[4],'thicket',spring,[...late,'dawn'],80],
    ['barn_owl',[4],'edge',cold,['night'],200],
    ['thermal_raven',[5],'lava',all,['day'],150],
    ['swallow',[5],'crag',['summer'],morning,125],
    ['redstart',[5],'crag',warm,morning],
    ['robin',[4,6,8],'wood',[...cold,'spring'],daylight],
    ['chaffinch',[3,6,8],'wood',warm,morning],
    ['tawny_owl',[6],'wood',cold,['night','dawn'],145],
    ['coal_tit',[6,7],'pine',spring,morning],
    ['coal_tit_winter',[6,7],'pine',['winter'],['day','dusk'],85],
    ['raven',[6,7,8],'north',all,daylight,82],
    ['loon',[3,4,6,7],'lake',[...warm,'autumn'],[...daylight,'night'],130],
    ['redwing',[1,2,3,4,6,8],'margin',warm,daylight,48],
    ['crow',[1,2,3,4,6,7,8],'working',all,daylight,72],
    ['hawk',[3],'dry',all,['day'],220],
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
    for (const [x,y,w,h] of map.fields || []) {
      for (let v=y;v<y+h;v++) for (let u=x;u<x+w;u++) {
        const i=v*map.w+u;
        if (!plants.has(i)) plants.set(i,'field');
      }
    }
    props.set(map,plants);
    return plants;
  }
  // Measure cover once per observation. The nearest point drives wind and rain.
  // Keep actual patches for singers too, so a reply can come from across the water.
  function habitat(map,x,y,town,hydrology,landscape=typeof Landscape==='undefined'?null:Landscape) {
    const sites={}, h={sites}, plants=index(map);
    // Use planted rushes at their original tile, independent of animation.
    const rushes=new Set();
    if (landscape && map.landscape?.chunks) {
      for (const p of landscape.visible(map.landscape,x-10,y-10,x+10,y+10))
        if (p.grass && p.r===2) rushes.add(p.anchor);
    }
    function hear(kind,point) {
      if (!h[kind] || point.d<h[kind].d) h[kind]=point;
      (sites[kind]??=[]).push(point);
    }
    for (let v=Math.max(0,Math.ceil(y-9));v<=Math.min(y+9,map.h-1);v++) {
      for (let u=Math.max(0,Math.ceil(x-9));u<=Math.min(x+9,map.w-1);u++) {
        const d=(u-x)**2+(v-y)**2;
        if (d>=81) continue;
        const point={x:u,y:v,d},i=v*map.w+u,t=map.t[i],o=map.o[i];
        const prop=plants.get(i),zone=map.ecology?.at(u,v);
        if (t===9) { hear('crag',point); hear('north',point); }
        if (t===4) {
          const ice=hydrology.iceAt(map,u,v);
          if (ice==='stable') continue;
          if (map.pal[map.b[i]]?.liquid==='lava') { hear('lava',point); continue; }
          hear('water',point);
          const fresh=map.freshwater?.has(i);
          const profile=fresh && map.hydrology?.profileAt?.(u,v);
          if (!map.b[i] && !fresh) hear('shore',point);
          // Inlets, river reaches and the estuary share Central Lake's body ID.
          const large=profile ? profile.bodyId==='central-lake' && profile.habitat?.startsWith('lake-') ||
            ['highwatch-north-lake','highwatch-saddle-lake'].includes(profile.bodyId) : zone==='lake';
          if (large && ice==='open') hear('lake',point);
          if (prop==='reeds' || profile?.cover==='reed' || (!zone && map.b[i]===2)) {
            hear('reeds',point);
            if (ice==='open') hear('margin',point);
          }
          continue;
        }
        const roof=map.landscape?.buildingCells.has(i);
        if ((t===2 || roof || prop==='field') && zone!=='desert') hear('working',point);
        if (map.estates?.treeClearance.has(i) || roof) continue;
        const tree=o>0&&o<4 && map.landscape?.trees.get(i);
        if (tree?.snag || tree?.r===6 && !tree.species) continue; // dead wood or Kell mushroom
        const kind=tree ? (tree.r===7 || tree.r===3 && tree.species===1 ? 'pine':'leaves') : prop;
        if (kind==='leaves'||kind==='pine') {
          hear(kind,point); hear('wood',point); hear('north',point);
        } else if (kind==='reeds' || rushes.has(i)) {
          const bank=[i-1,i+1,i-map.w,i+map.w].some(j=>map.t[j]===4 &&
            map.pal[map.b[j]]?.liquid!=='lava' && hydrology.iceAt(map,j%map.w,Math.floor(j/map.w))==='open');
          hear('reeds',point);
          if (bank || zone==='marsh') hear('margin',point);
        } else if (t<=1 && !o && !map.fo?.[i] && !town) {
          if (zone==='desert' || zone==='scrub') hear('dry',point);
          else if (zone ? zone==='meadow'||zone==='coast'||zone==='town' : map.b[i]!==9) hear('open',point);
        }
      }
    }
    if (town) {
      h.town=h.working || {x,y,d:0};
      sites.town=sites.working || [h.town];
    } else {
      const i=Math.round(y)*map.w+Math.round(x);
      if (h.wood && h.wood.d<=9 || map.fo?.[i]) delete h.open;
      if (h.wood && !map.fo?.[i]) { h.edge=h.wood; sites.edge=sites.wood; }
      if (h.wood && h.water) { h.thicket=h.wood; sites.thicket=sites.wood; }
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
    // Reeds follow the exposed wind. In trees, leave space between rustles
    // even when the forecast supplies a steady nonzero background wind.
    const pulse=Math.sin(time/8+region)*.45+Math.sin(time/21+region*2)*.55;
    const strength=weather.wind ?? (kind==='wind'?intensity:null);
    const wind=strength===null ? Math.max(0,pulse-.16)*.33 : strength*(.85+.15*pulse);
    // One four-second swell per 24 seconds. Offset its start within each
    // interval so nearby trees move together without a metronomic beat.
    const interval=Math.floor(time/24);
    const age=time-interval*24-10-5*Math.sin(interval*2.4+region);
    const swell=age>0 && age<4 ? Math.sin(Math.PI*age/4)**2 : 0;
    const trees=kind==='wind' || strength>=.75 ? wind*.28 : (strength??.3)*.28*swell;
    result.wind_leaves=leaves*trees;
    result.wind_reeds=level('reeds')*wind;
    result.wind_pines=pine*trees*(1-snow);
    result.wind_snow=pine*trees*snow;
    return Object.fromEntries(Object.entries(result).filter(([,v])=>v>.008)
      .sort((a,b)=>b[1]-a[1]).slice(0,3).map(([key,v])=>['field_'+key,v*(shelter ? .18 : 1)]));
  }
  function eligible(s) {
    const {kind,intensity,wind=0}=s.weather;
    if (s.shelter || kind==='ash' || wind>=.75 ||
        (['rain','snow','wind'].includes(kind) && intensity>=.5)) return [];
    return birds.filter(([name,regions,key,seasons,phases])=>{
      if (!regions.includes(s.region)||!s.h[key]||s.h[key].d>64||
          !seasons.includes(s.season)||!phases.includes(s.phase)) return false;
      if (name==='loon' && s.phase==='night' && (kind==='rain'||kind==='snow'||wind>.4)) return false;
      if (name==='hawk' && (s.h.water || s.h.wood?.d<=9 || kind==='rain'||kind==='snow')) return false;
      if (s.phase==='dawn' && s.light<.4 && ['chaffinch','woodpecker','coal_tit','reed_warbler','crow','redwing'].includes(name)) return false;
      return !(name==='tawny_owl' && s.phase==='dawn' && s.light>.45);
    });
  }
  // Chance of a second phrase, minimum and maximum onset spacing in seconds,
  // and chance of an answer. Other takes already contain a complete sequence.
  const bouts={
    loon:[.68,5,15,.22], redwing:[.45,4,9,.18],
    crow:[0,3,8,.22], raven:[0,4,9,.27], thermal_raven:[0,4,10,.12],
    thrush:[.52,3.5,6,.15], robin:[.39,4,8,.12], blackbird:[.42,5,9,.15],
    chaffinch:[.5,4,7,.16], nightingale:[.62,4,7,.2], redstart:[.35,3,6,.12],
    coal_tit:[.43,3,7,.13], coal_tit_winter:[.15,5,9,.08],
    woodpecker:[.3,4,8,.1], reed_warbler:[.55,3,6,.14], skylark:[.35,4,7,0],
    nightjar:[.38,4,8,0], pigeon:[.29,3,6,.08], gull:[0,3,6,.23], oystercatcher:[0,3,7,.17]
  };
  function valid(s,point) {
    if (!s || !point.id || point.session&&point.session.owner!==s.owner ||
        !eligible(s).some(([id])=>id===point.id)) return false;
    const sites=s.h.sites?.[point.key] || [s.h[point.key]];
    return sites.some(p=>p.x===point.x && p.y===point.y);
  }
  // Only a few recent singers are retained. Passing birds never claim a patch.
  const returnChance={thrush:.85,nightingale:.8,skylark:.8,reed_warbler:.75,robin:.7,
    chaffinch:.68,blackbird:.72,redwing:.6,redstart:.6,woodpecker:.45,coal_tit:.52,
    coal_tit_winter:.25,nightjar:.6,loon:.4,tawny_owl:.32,pigeon:.36,crow:.2,raven:.2,
    gull:.15,oystercatcher:.24,curlew:.18};
  function calls(clips,random=Math.random) {
    let next=null, pending=null, previous=null, owner;
    const local=new Map();
    const rests=new Map(),takes=new Map(),phrases=new Map();
    for (const clip of Object.keys(clips)) {
      const match=/^field_(.+)_\d+$/.exec(clip);
      if (!match || ['field_crow_5','field_raven_5'].includes(clip)) continue;
      if (!phrases.has(match[1])) phrases.set(match[1],[]);
      phrases.get(match[1]).push(clip);
    }
    const pick=list=>list[Math.floor(random()*list.length)];
    function plan(s,now) {
      const here=eligible(s);
      let returning;
      for(const [id,singer] of local){
        if(now>=singer.until){local.delete(id);continue;}
        if(singer.ready<=now&&valid(s,singer)&&here.length>1&&random()<returnChance[id]){
          returning=singer;
          break;
        }
      }
      const options=here.filter(([id])=>(rests.get(id)||0)<=now && phrases.has(id));
      if (!options.length&&!returning) return null;
      const others=options.filter(([id])=>id!==previous);
      const lake=options.find(([id])=>id==='loon' && s.phase!=='day' && s.h.lake.d<=25);
      const beach=others.filter(row=>row[2]==='shore' && s.h.shore.d<=4);
      const known=s.familiar&&options.filter(([id,,key])=>returnChance[id]&&s.familiar(id,s.h[key],s.region));
      const row=returning?here.find(([id])=>returning.id===id):
        lake || (known?.length&&random()<.35?pick(known):pick(beach.length?beach:others.length?others:options));
      const [id,,key]=row,prior=local.get(id);
      const site=prior&&valid(s,prior)?prior:s.h[key], level=.15+random()*.09;
      const {x,y}=site;
      const session=prior&&prior.x===x&&prior.y===y?prior.session:{owner};
      const singer={x,y,id,key,level,session};
      const queue=[];
      // Only commit shuffled takes on actual playback, including partial bouts.
      const variants=phrases.get(id);
      let used=takes.get(id)||[];
      function add(point,delay) {
        const exhausted=used.length===variants.length;
        const skip=exhausted ? used.slice(0,variants.length>1 ? 1 : 0) : used;
        const clip=pick(variants.filter(k=>!skip.includes(k)));
        used=[clip,...(exhausted ? [] : used)];
        queue.push({point,clip,delay,used});
      }
      if (id==='tawny_owl') {
        queue.push({point:singer,clip:'field_tawny_owl_1',delay:0},
          {point:singer,clip:'field_tawny_owl_2',delay:4.23});
        const other=s.h.sites?.[key]?.find(p=>p.d<=42&&(p.x-x)**2+(p.y-y)**2>=9);
        if(other&&random()<.2){
          const answer={...singer,x:other.x,y:other.y,level:level*.63};
          queue.push({point:answer,clip:'field_tawny_owl_1',delay:8+random()*7},
            {point:answer,clip:'field_tawny_owl_2',delay:4.23});
        }
      } else {
        add(singer,0);
        if (bouts[id]) {
          const [again,low,high,reply]=bouts[id];
          const delay=()=>low+random()*(high-low);
          if (random()>1-again) {
            if(id==='thrush')queue.push({...queue[0],delay:delay()});
            else add(singer,delay());
          }
          const nearby=s.h.sites?.[key]||[];
          const other=nearby.filter(p=>p.d<=42 && (p.x-x)**2+(p.y-y)**2>=9);
          if (other.length && random()>1-reply) {
            const {x,y}=pick(other), answer={x,y,id,key,level:level*.63,session};
            if (id==='crow' || id==='raven') queue.push({point:answer,clip:'field_'+id+'_5',delay:delay()});
            else add(answer,delay());
          } else if (id==='loon' && queue.length===2 && random()>.68) add(singer,delay());
        }
      }
      return {row,queue,due:now,first:true};
    }
    function update(s,now,play,warm) {
      if (!s) { pending=next=null; return; }
      if(owner!==s.owner){
        owner=s.owner;pending=next=previous=null;local.clear();rests.clear();takes.clear();
      }
      if (next===null) next=now+5+random()*7;
      if (!pending) {
        if (now<next) return;
        pending=plan(s,now);
        if (!pending) { next=now+3+random()*4; return; }
      }
      const {row,queue,due,first}=pending, [id,,,,,rest=38]=row;
      const {point,clip,used}=queue[0];
      // A fresh observation must confirm even a prefetched note. An interrupted
      // sequence never catches up or follows the listener to the next patch.
      if (!valid(s,point) || now>due+(first?3:.45)) {
        pending=null; next=Math.max(next,now+4); return;
      }
      if (now+.25<due) return;
      const at=Math.max(now,due);
      if (!play(clip,{...point,at,clip})) return;
      if (used) takes.set(id,used);
      if (first) {
        previous=id;
        const dawn=id==='loon' && s.phase==='dawn';
        rests.set(id,at+(dawn?60+random()*60:rest*(1+random()*.55)));
        if(returnChance[id]){
          const old=local.get(id);
          // Preserve the rest of each species and the global call budget.
          // A returning singer wins more of the next eligible opportunities.
          const until=old?.session===point.session?old.until:at+180;
          const ready=rests.get(id);
          local.set(id,{...point,ready,until});
        }
        const gap={dawn:10,day:23,dusk:19,night:48}[s.phase];
        const cost=id==='tawny_owl'?1:queue.length;
        next=at+gap*cost*(1+random())*(s.season==='winter'?1.65:1);
      }
      queue.shift();
      if (!queue.length) { pending=null; return; }
      pending.first=false;
      pending.due=at+queue[0].delay;
      warm?.(queue[0].clip);
    }
    return update;
  }
  return {habitat,weatherMix,eligible,calls,falloff,birds,valid};
})();
if (typeof module!=='undefined') module.exports=FieldSound;
