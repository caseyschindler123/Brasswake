// Selected by Geography only while building a living-waters survey. Each
// entry replaces a span between two original indices in downstream order.
// The adjoining fixed segments supply the tangents at either end.
const LivingChannels = (() => {
  const spans = {
    'stream-03':[[5,10,[[1503,1218],[1505,1225],[1497,1238]]]],
    'stream-04':[[4,5,[[385,1389],[394,1397]]]],
    'stream-05':[[1,5,[[1356,1974],[1348,1990],[1350,2003],[1366,2017],[1378,2033]]]],
    'stream-08':[[11,13,[[1045,1376],[1049,1390],[1061,1395]]]],
    'stream-09':[[6,7,[[1201,1291],[1205,1302]]]],
    'stream-12':[[0,1,[[1620,1625],[1633,1630]]]],
    'stream-14':[[3,5,[[946,1986],[953,1983],[960,1976]]]],
    'stream-16':[[33,39,[[1824,921],[1821,928],[1812,934],[1808,942]]]],
    'stream-17':[[23,26,[[1364,1283],[1359,1297],[1368,1307],[1364,1318],[1364,1322]]]],
    'stream-23':[[20,21,[[960,1501],[963,1491]]]],
    'stream-24':[[7,8,[[1648,461],[1659,459]]]],
    'stream-27':[[15,16,[[1226,2205],[1241,2212],[1251,2207],[1256,2208]]]],
    'stream-30':[[4,5,[[1635,704],[1645,708]]],[12,13,[[1694,682],[1699,670]]]],
    'stream-33':[[3,9,[[1406,884],[1394,873],[1392,858]]]],
    'stream-34':[[8,9,[[1199,416],[1197,406],[1196,397],[1197,391],[1197,389]]]],
    'stream-39':[[3,10,[[1199,732],[1194,744],[1184,750]]]],
    'stream-40':[[7,8,[[729,1849],[716,1855]]]],
    'stream-45':[[1,2,[[1764,346],[1752,342]]]],
    'stream-18':[[1,15,[
      [1876,1635],[1862,1646],[1846,1640],[1844,1624],[1836,1621],[1825,1633],
      [1822,1647],[1809,1653],[1792,1651],[1786,1664],[1791,1678],[1781,1691],
      [1760,1683],[1747,1689],[1753,1706],[1741,1715],[1725,1701],[1710,1703],
    ]]],
    'stream-26':[
      [0,5,[[1516,1826],[1511,1841],[1499,1847],[1499,1856],[1516,1863],
        [1527,1877],[1519,1894],[1527,1907],[1519,1919]]],
      [7,17,[[1533,1957],[1549,1960],[1555,1976],[1576,1978],[1582,1987]]],
    ],
    kell:[[11,14,[
      [1678,1122],[1702,1117],[1717,1107],[1715,1086],[1733,1081],[1762,1069],
      [1772,1057],[1787,1051],[1793,1043],[1798.65,1032],[1814.6,1018],[1827,1011],
    ]]],
    'highwatch-trunk':[[37,44,[[1246,823],[1244,835],[1265,841],[1297,852],[1308,870]]]],
    haverly:[[2,4,[[1365,1515],[1386,1497],[1394,1500],[1414,1512],[1427,1518]]]],
    'four-fords':[
      [12,14,[[940,1858],[941,1878],[932,1894]]],
      [16,17,[[989,1971],[988,1987],[991,2007],[984,2021],[991,2032],[1000,2044],[998,2060]]],
    ],
  };

  const distance=([x,y],[u,v])=>Math.hypot(u-x,v-y);
  function unit(a,b){
    const length=distance(a,b)||1;
    return [(b[0]-a[0])/length,(b[1]-a[1])/length];
  }
  const mix=(a,b,t)=>a+(b-a)*t;

  // Keep separate arc stations for width. Adding control points must
  // neither widen narrow streams nor shift the Highwatch lake transition.
  function refit(id,source){
    const points=[],stations=[];
    let next=0;
    for(const [start,end,inside] of spans[id]||[]){
      while(next<=start){
        points.push(source[next]);
        stations.push(next++);
      }
      const knots=[source[start],...inside,source[end]];
      const tangent=knots.map((p,i)=>{
        if(!i)return start?unit(source[start-1],p):unit(p,knots[1]);
        if(i===knots.length-1)return source[end+1]?unit(p,source[end+1]):unit(knots[i-1],p);
        const a=unit(knots[i-1],p),b=unit(p,knots[i+1]);
        return unit([0,0],[a[0]+b[0],a[1]+b[1]]);
      });
      const first=points.length;
      let length=0;
      for(let j=1;j<knots.length;j++){
        const a=knots[j-1],b=knots[j],span=distance(a,b);
        const count=Math.max(4,Math.ceil(span/2));
        for(let k=1;k<=count;k++){
          const t=k/count,s=1-t;
          const point=a.map((x,d)=>x*s*s*(1+2*t)+b[d]*t*t*(1+2*s)+
            3*.39*span*s*t*(s*tangent[j-1][d]-t*tangent[j][d]));
          length+=distance(points.at(-1),point);
          points.push(point);
          stations.push(length);
        }
      }
      for(let j=first;j<points.length;j++)stations[j]=mix(start,end,stations[j]/length);
      next=end+1;
    }
    while(next<source.length){
      points.push(source[next]);
      stations.push(next++);
    }
    return {points,stations};
  }

  // The one-cell tributaries gain a local side bay. Keep the full course
  // wadeable, even inside a fish refuge. Never widen a ford or the mouth.
  const pockets={
    'stream-01':[1440,542,'gravel-inflow','rock'],
    'stream-05':[1370,2020,'gravel-inflow','reed'],
    'stream-18':[1793,1680,'gravel-inflow','grass','fish-rillglass-dace'],
    'stream-24':[1737,444,'gravel-inflow','rock'],
    'stream-26':[1528,1883,'river-pool','wood','fish-rootscribe'],
    'stream-38':[1500,308,'cold-inflow','rock'],
    'stream-39':[1196,743,'river-run','wood'],
  };

  function survey(atlas){
    const rivers=atlas.rivers.map(([name,points,width])=>{
      // Leave the old tangent under the Haverly bridge and turn below it.
      const fixed=name==='Haverly'?[...points.slice(0,2),[1359,1516],...points.slice(2)]:
        name==='Kell'?[...points.slice(0,11),[1656,1147],...points.slice(11)]:points;
      return [name,refit(name.toLowerCase().replaceAll(' ','-'),fixed).points,width];
    });
    const {north,streams}=atlas.watershed;
    const trunk=refit('highwatch-trunk',north[0]);
    const revised=streams.map((points,i)=>{
      const id='stream-'+String(i+1).padStart(2,'0');
      if(!spans[id])return points;
      const downstream=i<7?points.slice().reverse():points;
      const fitted=refit(id,downstream).points;
      return i<7?fitted.reverse():fitted;
    });
    // A narrow rock spur projects from the southeast wall of the Kell gorge.
    // Leave these ledges dry even where the normal radius reaches them.
    const kellBank=(x,y)=>x<1801||x>1814||y<1025||y>1038||x+y<2838;
    return {...atlas,rivers,kellBank,watershed:{...atlas.watershed,streams:revised,
      north:[trunk.points,...north.slice(1)]},
      streamPockets:pockets,
      streamWidths:streams.map(p=>p.length>15?3:1),
      trunkProgress:(i,t)=>mix(trunk.stations[i-1],trunk.stations[i],t)/(north[0].length-1)};
  }

  // One localized section per discovery, matched by the actual landing.
  // The rocky stair lies inside the tarn, away from Stream 38's running lip.
  const banks=[
    ['highwatch-east-tarn',1470,293,'north-lake','rock','fish-twin-echo-char'],
    ['central-lake',940,1903,'river-pool','wood','fish-floodcall'],
  ];
  const tint=[0,244,201,147,42,9],gravel=2,marsh=3,cliff=4;
  function setBed(m,i,material,depth){
    m.waterBed[i]=8*material+depth;
    m.shoreField[i]=tint[depth];
  }
  function available(m,i){
    return m.t[i]===4&&m.freshwater.has(i)&&!m.bridgeWater?.has(i)&&
      !m.regionalWaterUnder?.has(i)&&!m.roadFordCells?.has(i)&&!m.harbourHullWater?.has(i);
  }

  // Measure curvature across several stations rather than comparing adjacent
  // grid cells. Inside shelves widen through the apex. The opposite bank
  // drops immediately and the open thread between the two stays deep.
  function bendBed(m,reach,points,radius){
    const closest=new Map();
    for(let j=2;j<points.length-2;j++){
      const [x,y]=points[j],before=points[j-2],after=points[j+2];
      if(distance(before,after)>14)continue;
      const [ax,ay]=unit(before,points[j]),[bx,by]=unit(points[j],after);
      const curve=ax*by-ay*bx;
      if(Math.abs(curve)<.09)continue;
      const [u,v]=unit(before,after);
      for(let row=Math.ceil(y-radius);row<=y+radius;row++)
        for(let col=Math.ceil(x-radius);col<=x+radius;col++){
          const dx=col-x,dy=row-y,ds=dx*dx+dy*dy,i=row*m.w+col;
          if(ds>radius*radius||(closest.get(i)?.ds??Infinity)<=ds||!available(m,i))continue;
          const offset=(dy*u-dx*v)*Math.sign(curve);
          closest.set(i,{ds,offset});
        }
    }
    for(const [i,{offset}] of closest){
      if(Math.abs(offset)<radius*.48)continue;
      const water=m.hydrology.profileAt(i%m.w,Math.floor(i/m.w));
      if(!water||water.name!==reach||water.bank>3)continue;
      if(offset>0)setBed(m,i,gravel,water.bank===1?2:3);
      else setBed(m,i,cliff,water.bank===1?4:5);
    }
  }

  function fitBed(m){
    const geography=typeof Geography==='undefined'?require('../geography'):Geography;
    const atlas=m.hydrology&&geography.waterAtlas();
    if(!atlas?.streamPockets||!m.waterBed||!m.shoreField)return;
    for(const [name,points,width] of atlas.rivers)bendBed(m,name==='Four Fords'?'Four Fords Outlet':name+' Inflow',points,width/2);
    bendBed(m,'Highwatch River',atlas.watershed.north[0],5.5);
    const waters=new Map();
    for(const [id,x,y,habitat,cover,discoveryId] of [
      ...Object.entries(pockets).map(([id,p])=>[id,...p]),...banks,
    ]){
      const stream=id.startsWith('stream-');
      const cells=new Map();
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const col=x+dx,row=y+dy,i=row*m.w+col;
        if(dx*dx+dy*dy>4||!available(m,i))continue;
        const p=m.hydrology.profileAt(col,row);
        if(!p||p.bodyId!==id||p.salinity!=='fresh')continue;
        if(stream?p.kind!=='stream':p.bank<2||id==='central-lake'&&p.name!=='Four Fords Outlet')continue;
        cells.set(i,{...p,habitat,cover,depth:stream?'shallow':'mid',
          reachId:id==='central-lake'?'four-fords':p.reachId,
          substrate:cover==='rock'?'rock':cover==='wood'?'soft-silt':'gravel',
          current:p.kind==='lake'?'still':'slow',openWater:false,discoveryId});
      }
      for(const [i,p] of cells){
        if(![1,-1,m.w,-m.w].some(d=>cells.has(i+d)))continue;
        setBed(m,i,stream?(cover==='wood'||cover==='reed'?marsh:gravel):cliff,stream?3:4);
        waters.set(i,p);
      }
    }
    m.channelRefuges=waters;
  }

  function profile(m,x,y){
    if(!m?.channelRefuges||!Number.isInteger(x)||!Number.isInteger(y)||
      x<0||x>=m.w||y<0||y>=m.h)return null;
    const i=y*m.w+x,p=m.channelRefuges.get(i);
    return p&&available(m,i)&&!m.hydrology.ice?.has(i)?p:null;
  }

  // Preserve the fork and the short east walk north of Tallyport after
  // water changes shift the regional tree and loose stone placements.
  const woodlandPaths=[
    [[1023,2040],[1027,2040],[1027,2034],[1026,2034],[1026,2029]],
    [[1023,2043],[1027,2043]]
  ];
  return {survey,fitBed,profile,woodlandPaths};
})();
if(typeof module!=='undefined')module.exports=LivingChannels;
