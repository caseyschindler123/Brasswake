// Blackwake has an independent settlement identity and uses the surrounding palette.
const BlackwakePlan = (() => {
  const id = 'blackwake';
  const survey = {"warningSign":[1543,135],"townSquare":[1968,196],"privateWharf":[1964,223],"approximateLandOutline":[[1515,84],[1572,75],[1600,88],[1648,74],[1695,100],[1712,120],[1762,111],[1796,134],[1812,127],[1853,143],[1895,135],[1932,153],[1963,139],[2022,155],[2052,184],[2058,234],[2032,281],[2003,301],[1963,292],[1959,276],[1992,272],[2012,245],[1986,224],[1941,215],[1918,228],[1894,211],[1867,216],[1833,194],[1805,197],[1785,183],[1737,191],[1707,178],[1681,184],[1664,157],[1637,146],[1596,155],[1579,147],[1509,165]],"trail":[[1551,136],[1573,134],[1589,140],[1634,133],[1669,148],[1689,172],[1719,172],[1741,181],[1786,170],[1809,186],[1834,182],[1867,202],[1900,199],[1921,216],[1938,202],[1968,196]],"trailLength":459};
  const {warningSign, townSquare, privateWharf, approximateLandOutline: outline, trail} = survey;
  const warning = 'The guards can’t help you past this sign. Turn back now if you want their protection.';
  const [sx, sy] = townSquare;
  const at = (dx, dy) => [sx + dx, sy + dy];
  const lots = [
    { id:'tavern', kind:'tavern', slot:'tavern', name:'The Bloodied Coin', at:at(-14,-12), w:9, h:6 },
    { id:'bank', kind:'banker', slot:'bank', name:'Black Bank', at:at(4,-12), w:8, h:6 },
    { id:'market', kind:'stallkeep', slot:'shop', name:'Black Market', at:at(-13,3), w:8, h:6 },
    { id:'healer', kind:'healer', slot:'healer', name:'Outlaw Healer', at:at(5,4), w:7, h:6 },
    { id:'smith', kind:'specialist', slot:'work', name:'Blackwake Smithy', profession:'smith', at:at(17,-7), w:8, h:6 },
    { id:'guild', kind:'folk', slot:'guild', name:'Thieves’ Guild', at:at(17,5), w:9, h:7 },
    { id:'broker', kind:'folk', slot:'shop', name:'Passage Broker', at:at(-13,13), w:7, h:5 },
    { id:'stable', kind:'stablekeep', slot:'stable', name:'Blackwake Stables', at:at(-33,-8), w:9, h:6 },
    { id:'builder', kind:'architect', slot:'architect', name:'Cove Builder', at:at(14,-17), w:9, h:6 }
  ];
  const cottages = [
    { id:'cottage-1', at:at(-26,-16), w:6, h:5 },
    { id:'cottage-2', at:at(-22,3), w:6, h:5 },
    { id:'cottage-3', at:at(15,-26), w:6, h:5 },
    { id:'cottage-4', at:at(25,-17), w:6, h:5 }
  ];
  const streets = [
    {name:'Salt Lane', path:[at(-38,0),at(-22,0),at(-17,-1),at(-6,0),at(8,0),at(15,1),at(26,1),at(30,0),at(40,0)], width:2},
    {name:'Ropewalk', path:[at(-19,-1),at(-18,-4),at(-16,-5),at(10,-5),at(14,-4),at(14,1)], width:1},
    {name:'Cutpurse Alley', path:[at(27,1),at(27,12),at(25,13),at(15,13),at(9,11),at(5,11),at(-3,13)], width:1},
    {name:'Quay Road', path:[at(-3,0),at(-3,18),at(-4,22),at(-4,25)], width:2},
    // Narrow earth turns from the working streets to the service doors.
    {name:'Ropewalk', path:[at(14,-4),at(14,-8),at(16,-10),at(18,-10),at(18,-11)], width:0},
    {name:'Quay Road', path:[at(-9,9),at(-7,10),at(-3,10)], width:0},
    {name:'Quay Road', path:[at(-10,18),at(-8,19),at(-4,19)], width:0},
    {name:'Salt Lane', path:[at(-23,-11),at(-22,-9),at(-22,0)], width:0},
    {name:'Salt Lane', path:[at(-19,8),at(-20,9),at(-22,9),at(-24,7),at(-24,0)], width:0},
    {name:'Ropewalk', path:[at(18,-21),at(17,-19),at(14,-19),at(12,-17),at(12,-10),at(14,-8)], width:0},
    {name:'Cutpurse Alley', path:[at(28,-12),at(28,-6),at(27,-4),at(27,1)], width:0}
  ];

  function inside(x,y,polygon) {
    let result=false;
    for(let i=0,last=polygon.length-1;i<polygon.length;last=i++){
      const [ax,ay]=polygon[i], [bx,by]=polygon[last];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)result=!result;
    }
    return result;
  }

  function raster(points) {
    const cells=[];
    for(let i=1;i<points.length;i++){
      const [ax,ay]=points[i-1], [bx,by]=points[i];
      const length=Math.max(Math.abs(bx-ax),Math.abs(by-ay));
      for(let tick=0;tick<=length;tick++){
        const fraction=length?tick/length:0;
        const x=Math.round(ax+(bx-ax)*fraction),y=Math.round(ay+(by-ay)*fraction);
        const last=cells.at(-1);
        if(last&&last[0]!==x&&last[1]!==y)cells.push([last[0],y]);
        if(!last||last[0]!==x||last[1]!==y)cells.push([x,y]);
      }
    }
    return cells;
  }

  const width=2;
  const ledge=raster([warningSign,...trail]);
  const dock=[privateWharf[0],privateWharf[1]-1];
  const water=privateWharf;
  const squareBounds=[sx-38,sy-33,sx+30,sy+23];
  const housing=[[sx+33,sy-15,sx+48,sy-3],[sx+33,sy+3,sx+48,sy+16]];
  const town=(x,y)=>[squareBounds,...housing,[sx+30,sy-2,sx+48,sy+2]]
    .some(([left,top,right,bottom])=>x>=left&&y>=top&&x<=right&&y<=bottom);
  const withinPath=(x,y,first)=> Math.abs(x-first[0])<=width&&Math.abs(y-first[1])<=width;
  const dockWalk=raster([at(-4,20),dock]);
  const publicFootprint=[];
  const xs=outline.map(([x])=>x), ys=outline.map(([,y])=>y);
  for(let y=Math.min(...ys);y<=Math.max(...ys);y++)
    for(let x=Math.min(...xs);x<=Math.max(...xs);x++)
      if(inside(x+.5,y+.5,outline))publicFootprint.push([x,y]);

  const terrain=new Map();
  const key=(x,y)=>x+','+y;
  for(const [x,y] of publicFootprint)terrain.set(key(x,y),{x,y,type:'cliff'});

  // The shelf can extend beyond the stylised line of the base contour.
  function stroke(cells,radius,type,ward){
    for(const [x,y] of cells)
      for(let dy=-radius;dy<=radius;dy++)
        for(let dx=-radius;dx<=radius;dx++){
          const u=x+dx, v=y+dy;
          if(type==='cliff'&&terrain.has(key(u,v)))continue;
          const id=key(u,v);
          terrain.set(id,{x:u,y:v,type,ward:ward||terrain.get(id)?.ward});
        }
  }
  stroke(ledge,width+2,'cliff');
  stroke(ledge,width,'trail');
  const first=[];
  for(const {x,y,type} of terrain.values())if(type==='trail'&&withinPath(x,y,warningSign))first.push([x,y]);
  // Keep the last dry curve before the sign as ordinary ground.
  stroke(first,0,'mouth');
  for(let y=squareBounds[1];y<=squareBounds[3];y++)
    for(let x=squareBounds[0];x<=squareBounds[2];x++)
      terrain.set(key(x,y),{x,y,type:'town'});
  for(const [left,top,right,bottom] of housing)
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)
      terrain.set(key(x,y),{x,y,type:'housing'});
  // Paint lanes first so they meet the outside edge of the main street.
  // Keep the ward on the same curved raster as the ground.
  for(const {path,width,name} of [...streets].reverse())
    stroke(raster(path),width,width?'street':'lane',name);
  stroke(raster([at(-5,-2),at(5,-2),at(5,2),at(-5,2)]),2,'square');
  stroke(dockWalk,1,'dock');
  const margins=[];
  for(const {x,y,type} of terrain.values()){
    if(type==='cliff'||type==='mouth'||type==='dock')continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])
      if(!terrain.has(key(x+dx,y+dy)))margins.push([x+dx,y+dy]);
  }
  stroke(margins,0,'cliff');
  // A three-tile mooring face sits next to the unaltered open cove.
  for(let dx=-4;dx<=4;dx++)
    for(let dy=1;dy<=6;dy++)terrain.delete(key(dock[0]+dx,dock[1]+dy));

  const suspicionTime={merchant:120,resident:90,thief:60,bandit:45,murderer:30,notorious:15};
  const suspicionRate={innocent:1,criminal:.5,wanted:0,murderer:0,hunter:1.5};
  function suspicion(value,seconds,role,standing,visible){
    const rate=visible?(suspicionRate[standing]??1)/(suspicionTime[role]??90):-.025;
    return Math.max(0,Math.min(1,value+seconds*rate));
  }
  function suspicionStage(value){
    return value>=1?'Hostile':value>=.75?'Following':value>=.5?'Approaching':
      value>=.25?'Watching':value>0?'Noticed':'';
  }
  return {id,warning,warningSign,townSquare,ledge,width,lots,cottages,streets,dock,water,town,terrain,
    suspicion,suspicionStage};
})();
if(typeof module!=='undefined')module.exports=BlackwakePlan;
