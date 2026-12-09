const FishingSchools = (() => {
  const geography=typeof Geography==='undefined'?require('./geography'):Geography;
  const boats=typeof PersonalBoats==='undefined'?require('./personal_boats'):PersonalBoats;
  const [mapWidth]=geography.size;
  const seams=[
    {id:'kell-cold-bend',region:6,name:'Kell Inflow',habitat:'cold-inflow',x:1310,y:1340,radius:15},
    {id:'haverly-upper-bend',region:3,name:'Haverly Inflow',habitat:'gravel-inflow',x:1435,y:1538,radius:15},
    {id:'four-fords-bend',region:4,name:'Four Fords Outlet',habitat:'river-pool',radius:6},
  ];
  const shelf=new Map([
    ['west-tallyport-shelf','shelf-break'],
    ['western-outer-bank','outer-bank'],
    ['western-warm-shelf','warm-shelf'],
    ['offshore-rocks','cold-shelf'],
    ['highwatch-outer-shelf','deep-slope'],
  ]);
  const trophy=new Map([
    ['western-warm-current','warm-current'],
    ['western-outer-bank','outer-bank'],
    ['western-canyon','canyon'],
  ]);
  // The charted Highwatch shelf lies inland in this survey; use the nearest
  // open cold shelf west of the rocks without relabelling native water.
  const highwatchShelf={x:1647,y:220,radius:7};
  const seaSites=new Map(boats.waters.filter(site=>shelf.has(site.id)||trophy.has(site.id)).map(site=>[site.id,site]));

  const sameTile=(point,x,y)=>point?.[0]===x&&point[1]===y;
  const inRadius=(x,y,site)=>Math.hypot(x-site.x,y-site.y)<=site.radius;
  const includesTile=(tiles,x,y)=>Array.isArray(tiles)&&tiles.some(point=>sameTile(point,x,y));

  function nearSeam(x,y,seam) {
    if(seam.x!==undefined)return inRadius(x,y,seam);
    for(const index of geography.riverBars().get(seam.id)||[]){
      if(Math.hypot(x-index%mapWidth,y-Math.floor(index/mapWidth))<=seam.radius)return true;
    }
    return false;
  }

  // The scene supplies a current reachable patch and the occupied boat record.
  function at(water,boat) {
    if(!water||!boat||water.inspectOnly||water.access!=='boat'||
      water.boatId!==boat.id||water.worldId!==boat.world||!sameTile(water.stance,Math.round(boat.x),Math.round(boat.y))||
      water.patchReachable!==true||typeof water.patchId!=='string'||!water.patchId||
      !Number.isSafeInteger(water.patchExpires)||water.patchExpires<=0)return null;
    const {x,y}=water;
    if(!Number.isInteger(x)||!Number.isInteger(y)||!sameTile(water.waterTile,x,y)||
      !includesTile(water.patchTiles,x,y))return null;
    const ax=x-x%2,ay=y-y%2;
    if(!sameTile(water.patchCell,ax,ay)||!includesTile(water.patchFootprint,ax,ay))return null;

    const offshore=boat.hull==='offshore-boat';
    const shelfBoat=offshore||boat.hull==='fishing-lugger';
    let kind,id;
    if(boat.hull==='riverboat'&&water.salinity==='fresh'&&water.bodyId==='central-lake'){
      const seam=seams.find(site=>site.region===water.region&&site.name===water.name&&
        site.habitat===water.waterHabitat&&nearSeam(x,y,site));
      if(seam){kind='seam';id=seam.id;}
    }else if(water.salinity==='salt'&&water.bodyId==='outer-sea'&&water.openWater&&water.depth==='deep'){
      const site=seaSites.get(water.groundId);
      if(site&&site.region===water.region&&inRadius(x,y,site)){
        if(offshore&&trophy.get(site.id)===water.waterHabitat)kind='trophy';
        else if(shelfBoat&&shelf.get(site.id)===water.waterHabitat)kind='shelf';
        id=site.id;
      }else if(shelfBoat&&water.region===7&&water.waterHabitat==='cold-shelf'&&inRadius(x,y,highwatchShelf)){
        kind='shelf';id='highwatch-outer-shelf';
      }
    }
    return kind?{id,kind,generation:water.patchId}:null;
  }

  return {at};
})();
if(typeof module!=='undefined')module.exports=FishingSchools;
