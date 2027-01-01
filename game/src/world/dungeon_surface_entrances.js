/* Native packed-art pixels, measured from the same sill anchor used for drawing.
   Front traces run left to right through the jambs and the recessed stair.
   Rear points are the ground contact behind the painted overhang. */
const DungeonSurfaceEntrances = (() => {
  const tile = 48;
  const records = [
    { id:'bilge-vaults', at:[967,2177], size:[448,192], anchor:[202,174],
      sill:[151,253], front:[[5,166],[30,181],[61,181],[115,175],[151,174],[151,153],[253,153],[253,174],[284,180],[343,177],[400,177],[441,165]],
      rear:[[5,154],[45,107],[109,71],[188,44],[251,49],[315,87],[379,117],[435,140],[441,151]], fill:'#807468', paving:2 },
    { id:'sunken-sluice', at:[1692,2670], size:[309,126], anchor:[114,112],
      sill:[85,142], front:[[32,104],[73,110],[85,112],[85,91],[142,91],[142,112],[189,112],[255,105],[278,90]],
      rear:[[32,77],[66,41],[119,29],[181,51],[228,47],[260,58],[278,73]], fill:'#59684a', paving:2 },
    { id:'old-barrows', at:[1467,1864], size:[450,223], anchor:[224,173],
      sill:[186,262], front:[[34,145],[79,165],[124,179],[176,183],[186,173],[188,151],[260,151],[262,173],[280,182],[343,176],[410,134]],
      rear:[[34,131],[58,92],[126,60],[219,31],[297,41],[371,73],[410,108]], fill:'#756b52', paving:2 },
    { id:'tanglewarren', at:[1027,1656], size:[484,191], anchor:[235,145],
      sill:[199,271], front:[[37,137],[90,144],[155,148],[189,146],[199,145],[205,123],[266,123],[271,145],[311,141],[374,132],[443,120]],
      rear:[[37,128],[105,92],[182,53],[240,44],[303,62],[363,93],[443,112]], fill:'#5c553b', paving:2 },
    { id:'slagdeep', at:[339,1363], size:[470,210], anchor:[252,151],
      sill:[207,297], front:[[14,199],[50,175],[97,166],[129,150],[147,131],[177,119],[195,147],[207,151],[207,124],[297,124],[297,151],[329,153],[391,147],[447,120]],
      rear:[[14,185],[42,153],[17,148],[55,119],[123,87],[171,78],[207,53],[311,52],[356,65],[405,77],[447,107]], fill:'#55443d', paving:2 },
    { id:'crystal-vaults', at:[1604,1108], size:[424,196], anchor:[255,153],
      sill:[214,307], front:[[31,119],[90,135],[138,152],[172,164],[206,162],[214,153],[221,125],[300,125],[307,153],[327,131],[361,98],[399,76]],
      rear:[[31,110],[94,71],[171,50],[259,28],[337,33],[399,69]], fill:'#535060', paving:2 },
    { id:'ice-halls', at:[1512,386], size:[458,226], anchor:[238,178],
      sill:[194,277], front:[[35,165],[70,180],[106,175],[159,182],[184,180],[194,178],[198,151],[273,151],[277,178],[310,171],[367,150],[419,116]],
      rear:[[35,150],[83,110],[144,74],[237,55],[339,38],[397,52],[419,96]], fill:'#7e8a8c', paving:2 },
    { id:'sealed-stacks', at:[909,696], size:[467,196], anchor:[233,180],
      // The barred bay to the right of the stairs is part of the wall.
      sill:[160,274], front:[[24,116],[61,142],[105,158],[121,178],[160,180],[160,146],[274,146],[274,180],[349,178],[374,161],[421,140],[443,110]],
      rear:[[24,101],[40,69],[103,32],[227,17],[360,27],[422,62],[443,97]], fill:'#8b7c63', paving:3 },
  ];
  // The overworld ground maps ([dx,dy]) to ([dx-dy,(dx+dy)/2]).
  // The paintings are billboards, so invert that frame for their ground traces.
  const worldPoint=(u,v)=>[v+u/2,v-u/2];
  const projected=(x,y)=>[x-y,(x+y)/2];
  for (const record of records) {
    const [ax,ay]=record.anchor;
    const ground=(x,y)=>worldPoint((x-ax)/tile,(y-ay)/tile);
    const points=record.front.concat(record.rear.slice().reverse()).map(([x,y])=>
      ground(x,y).map(p=>p+.5));
    const [w,h]=record.size;
    const corners=[[0,0],[0,h],[w,0],[w,h]].map(([x,y])=>ground(x,y));
    record.bounds=[0,1].map(axis=>[Math.min(...corners.map(p=>p[axis])),Math.max(...corners.map(p=>p[axis]))]);
    record.base={points,centerFeet:true,edges:points.map((a,i)=>({a,b:points[(i+1)%points.length]}))};
    record.open=record.sill.map(x=>(x-ax)/tile);
    record.facing=[1,1];
    record.cover=record.size.map((size,i)=>[-record.anchor[i]/tile,(size-record.anchor[i])/tile]);
  }
  function clear(record,x,y,nx,ny,radius) {
    return !LandmarkFootprints.footInside(record.base,nx,ny)&&
      LandmarkFootprints.footClear(record.base,x,y,nx,ny,radius);
  }
  function crossing(record,x,y,nx,ny,radius) {
    const [u,v]=projected(x,y), [nextU,nextV]=projected(nx,ny);
    if(v<=0||nextV>0)return false;
    const at=u+(nextU-u)*v/(v-nextV);
    return at>=record.open[0]+radius*Math.SQRT2&&at<=record.open[1]-radius*Math.SQRT2;
  }
  function tap(record,x,y) {
    return x>=record.open[0]&&x<=record.open[1]&&y>=-.38&&y<=.6;
  }
  return {records,clear,crossing,tap};
})();
if(typeof module!=='undefined')module.exports=DungeonSurfaceEntrances;
