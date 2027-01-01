// Stations are projected onto the fitted course once, so a channel can
// move without leaving a whitewater or fishing marker behind on dry land.
const WaterPassages=(()=>{
  // Reach, name, crest, quiet centre, basin length, restricted casting.
  const sites=[
    ['highwatch-trunk','Slate Narrows',1307,669,1274,690,80,true],
    ['highwatch-trunk','Split Tooth',1242,961,1218,1012,114,true],
    ['highwatch-trunk','White Stair',1115,1129,1102,1175,91,true],
    ['kell','Kell Gate',1669,1127,1717,1115,103,true],
    ['kell','Shale Chute',1830,1015,1834,986,42,true],
    ['haverly','Willow Race',1377,1512,1398,1505,44],
    ['haverly','Lower Haverly',1661,1675,1668,1697,28],
    ['four-fords','Fords Steps',944,1863,935,1880,19],
    ['highwatch-trunk','Saddle Run',1343,417,1331,454,70],
    ['highwatch-trunk','Birch Hollow',1244,821,1285,846,78],
    ['highwatch-north-lake-outlet','North Spill',1438,493,1402,493,62],
    ['highwatch-east-tarn-outlet','Tarn Steps',1397,318,1376,323,24],
    ['kell','Upper Kell',1262,1391,1286,1374,36],
    ['kell','Kell riffle',1325,1337,1362,1331,20],
    ['haverly','Haverly riffle',1553,1621,1587,1638,24],
    ['four-fords','Four Fords riffle',1017,1684,984,1702,20],
    ['stream-01','Stream 01 steps',1469,513,1453,527,12],
    ['stream-07','Stream 07 steps',1688,2757,1713,2771,14],
    ['stream-09','Stream 09 steps',1211,1269,1199,1300,11],
    ['stream-16','Stream 16 steps',1798,959,1779,976,11],
    ['stream-17','Stream 17 steps',1418,1082,1419,1099,14],
    ['stream-19','Stream 19 steps',1668,333,1638,330,19],
    ['stream-20','Stream 20 steps',683,601,709,587,13],
    ['stream-21','Stream 21 steps',1610,1086,1619,1056,11],
    ['stream-23','Stream 23 steps',1009,1639,994,1611,10],
    ['stream-24','Stream 24 steps',1752,438,1785,439,14],
    ['stream-27','Stream 27 steps',1128,2211,1158,2208,12],
    ['stream-28','Stream 28 steps',1307,2594,1303,2573,15],
    ['stream-30','Stream 30 steps',1646,704,1667,700,14],
    ['stream-35','Stream 35 steps',1015,373,1000,401,17],
    ['stream-41','Stream 41 steps',1596,1530,1578,1515,15],
  ].map(([reach,name,x,y,px,py,length,boat=false])=>({reach,name,x,y,px,py,length,boat}));
  const bands=['Sheltered','Coastal','Exposed','Rough','Outer swell'];
  const breaks=[
    [1647,220,111,35,-.4],[1977,1065,113,46,.65],[766,2078,78,29,-.45],
    [1508,2989,80,35,-.12],[76,1251,64,34,1.04],[2088,1389,76,39,.75],
    [328,346,97,46,.2],[1164,3027,90,41,-.6]
  ];
  const clamp=t=>Math.min(1,Math.max(0,t));
  // Four-tile samples. Sweep each direction from the coast. The eight
  // fetch distances stop at the first land and are capped at 192 tiles.
  function seaChart(m){
    const w=Math.ceil(m.w/4),h=Math.ceil(m.h/4),n=w*h;
    const wet=new Uint8Array(n),dist=new Float32Array(n),fetch=new Float32Array(n);
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      let count=0;
      for(let v=4*y;v<4*y+4&&v<m.h;v++)for(let u=4*x;u<4*x+4&&u<m.w;u++){
        const k=v*m.w+u;
        if(!m.b[k]&&m.t[k]===4&&!m.freshwater?.has(k))count++;
      }
      if(count>=8){wet[i]=1;dist[i]=192;}
    }
    const ray=new Float32Array(n);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const step=4*Math.hypot(dx,dy),delta=dx+w*dy;
      for(let y=dy>0?h-1:0;y>=0&&y<h;y+=dy>0?-1:1){
        for(let x=dx>0?w-1:0;x>=0&&x<w;x+=dx>0?-1:1){
          const i=y*w+x,j=i+delta;
          if(!wet[i])continue;
          const edge=x+dx<0||x+dx>=w||y+dy<0||y+dy>=h;
          ray[i]=edge?192:wet[j]?Math.min(192,ray[j]+step):0;
          fetch[i]+=ray[i];
          if(!edge)dist[i]=Math.min(dist[i],dist[j]+step);
        }
      }
    }
    for(let i=0;i<n;i++)fetch[i]=.56*clamp(dist[i]/130)+.44*fetch[i]/1536;
    for(const [a,b] of [[fetch,ray],[ray,fetch]]){
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=y*w+x,l=x?-1:0,r=x<w-1?1:0,t=y?-w:0,d=y<h-1?w:0;
        b[i]=(a[i+t+l]+a[i+t]+a[i+t+r]+a[i+l]+a[i]+a[i+r]+a[i+d+l]+a[i+d]+a[i+d+r])/9;
      }
    }
    for(const [cx,cy,u,v,angle] of breaks){
      const c=Math.cos(angle),s=Math.sin(angle);
      for(let y=Math.max(0,Math.floor((cy-u)/4));y<h&&y*4<=cy+u;y++){
        for(let x=Math.max(0,Math.floor((cx-u)/4));x<w&&x*4<=cx+u;x++){
          const i=y*w+x,a=x*4+2-cx,b=y*4+2-cy;
          const r=((a*c+b*s)/u)**2+((b*c-a*s)/v)**2;
          fetch[i]+=.34*Math.max(0,1-r)*clamp((dist[i]-5)/16);
        }
      }
    }
    for(let i=0;i<n;i++)wet[i]=Math.round(255*clamp(dist[i]<=5?Math.min(.175,fetch[i]):fetch[i]));
    return {w,h,data:wet};
  }
  function band(chart,x,y){
    const {w,h,data}=chart;
    const u=Math.min(w-1,Math.max(0,(x-1.5)/4)),v=Math.min(h-1,Math.max(0,(y-1.5)/4));
    const i=Math.floor(u)+Math.floor(v)*w,r=u<w-1?1:0,b=v<h-1?w:0;
    const s=u%1,t=v%1;
    const score=((data[i]*(1-s)+data[i+r]*s)*(1-t)+(data[i+b]*(1-s)+data[i+b+r]*s)*t)/255;
    return score<.235?0:score<.46?1:score<.70?2:score<.905?3:4;
  }
  function risk(hull,exposure,speed=0){
    if(hull==='offshore-boat')return 0;
    if(hull==='canoe')return Math.max(speed>=1.2?3:speed>=.85?2:speed>=.65?1:0,Math.min(3,exposure));
    return Math.max(0,exposure-(hull==='riverboat'?1:2));
  }
  const tipSeconds=Object.freeze({risk:24,extreme:6});
  // Only time under player control counts. Keep partial exposure across
  // reloads and hull changes. The first two seconds allow a course change.
  function advance(boat,level,dt){
    const prior=Number.isFinite(boat.instability)?clamp(boat.instability):0;
    const time=Math.max(0,Math.min(Number.isFinite(dt)?dt:0,.125));
    if(!prior&&!boat.chopTime&&level<2)return false;
    const grace=Math.min(2,Math.max(0,Number(boat.chopTime)||0));
    const exposed=Math.max(0,grace+time-2);
    boat.instability=clamp(prior+(level<2?-time/6:exposed/(level===3?tipSeconds.extreme:tipSeconds.risk)));
    boat.chopTime=level<2&&!boat.instability?0:Math.min(2,grace+time);
    return boat.instability>=1;
  }
  // Guide the pilot back over water this hull actually crossed. Never
  // guess a shortcut through a cliff or show a bearing after a load.
  function retreat(trail,x,y,level,project){
    const last=trail.at(-1);
    if(level<2){
      trail.length=0;
      trail.push([x,y]);
      return '';
    }
    if(!last)return '';
    if(Math.max(Math.abs(x-last[0]),Math.abs(y-last[1]))>1){
      trail.length=0;
      return '';
    }
    const i=trail.findIndex(p=>p[0]===x&&p[1]===y);
    if(i>=0)trail.length=i+1;
    else if(trail.length<128)trail.push([x,y]);
    else trail.length=0;
    const back=trail.at(-2);
    if(!back)return '';
    const dx=back[0]-x,dy=back[1]-y;
    const [u,v]=project?project(dx,dy):[dx,dy];
    return ['→','↘','↓','↙','←','↖','↑','↗'][(8+Math.round(Math.atan2(v,u)*4/Math.PI))%8];
  }
  function fitPools(m,hydro){
    // Keep running streams wadeable. Fit a short bed of gravel and a
    // deeper centre in slack water beyond the rapid, away from crossings.
    for(const line of m.hydrology.lines.values())for(const p of line.pools||[]){
      if(!p.reach.startsWith('stream-')&&!p.reach.endsWith('-outlet'))continue;
      for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
        const x=p.px+dx,y=p.py+dy,i=y*m.w+x,d=dx*dx+dy*dy;
        if(d>25||m.t[i]!==4||m.bridgeWater?.has(i)||m.regionalWaterUnder?.has(i)||
          m.roadFordCells?.has(i)||m.channelRefuges?.has(i)||hydro.poolAt(m,x,y)!==p)continue;
        const bed=m.waterBed[i]&7;
        if(bed>=4||!bed&&!p.reach.startsWith('stream-'))continue;
        const level=d<=9?3:2;
        if(level<bed)continue;
        m.waterBed[i]=16+level;
        m.shoreField[i]=level===3?147:201;
      }
    }
  }
  return {sites,seaChart,band,bands,risk,tipSeconds,advance,retreat,fitPools};
})();
if(typeof module!=='undefined')module.exports=WaterPassages;
