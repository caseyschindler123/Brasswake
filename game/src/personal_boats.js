const PersonalBoats = (() => {
  const geography=typeof Geography==='undefined'?require('./geography'):Geography;
  // Hull dimensions use the 1.50 m world tile. Capacities are designated
  // cargo allowances in integer grams, after room for crew and working gear.
  const classes=Object.freeze([
    Object.freeze({id:'coastal-skiff',name:'Skiff',length:3.3,beam:1.05,clearHeight:1.5,price:600,capacityGrams:50000}),
    Object.freeze({id:'fishing-lugger',name:'Fishing lugger',length:4.75,beam:1.5,clearHeight:3.25,price:6000,capacityGrams:150000}),
    Object.freeze({id:'offshore-boat',name:'Offshore boat',length:7.35,beam:2.25,clearHeight:2.25,price:14000,capacityGrams:800000}),
    Object.freeze({id:'riverboat',name:'Riverboat',length:4.1,beam:1.26,clearHeight:1.5,price:2400,capacityGrams:100000,
      seaSpeed:3.4,riverSpeed:3.8,driftSpeed:.42}),
  ]);
  const [skiff]=classes;
  const riverboat=classes.find(model=>model.id==='riverboat');
  const seaSpeed=4.4;
  const {id:hull,price}=skiff;
  const classOf=id=>classes.find(boat=>boat.id===id);
  const offers=dock=>dock?classes:[];
  const [pierX,pierY]=geography.fromTownSurvey(1,240,950);
  const [skerryX,skerryY]=geography.fromTownSurvey(1,232,931);
  const docks = [
    [1,pierX,pierY,0,-1,'pier-skerry',skerryX,skerryY],
    [2,1513,2931,-1,0,'reed-cove',1496,2934],
    [3,1434,2049,0,1,'shell-beach',1436,2067],
    [4,664,1674,-1,0,'gravel-bar',646,1676],
    [5,166,1278,-1,0,'black-sand-islet',147,1280],
    [6,1745,1239,0,1,'shingle-reef',1747,1257],
    [7,1701,277,0,-1,'offshore-rocks',1703,258],
    [8,834,747,0,-1,'harbour-garden',707,785],
  ].map(([region,x,y,dx,dy,id,ox,oy])=>({region,x,y,dx,dy,id,ox,oy}));
  const launchDocks=[...docks,geography.lakeLaunch];
  const localHabitats=['salt-cove','brackish-inlet','salt-cove','salt-cove','salt-reef','salt-reef','deep-offshore','salt-cove'];
  const shores=docks.map((d,i)=>({id:d.id,region:d.region,x:d.ox,y:d.oy,habitat:localHabitats[i],radius:5,land:i!==5&&i!==6}));
  const offshore=[
    {id:'west-tallyport-shelf',region:1,x:143,y:904,habitat:'deep-offshore',radius:10,land:false},
    {id:'highwatch-outer-shelf',region:7,x:650,y:35,habitat:'deep-offshore',radius:12,land:false},
    {id:'brackwater-south-reef',region:2,x:632,y:1133,habitat:'salt-reef',radius:8,land:false},
    {id:'east-kell-reef',region:6,x:751,y:461,habitat:'salt-reef',radius:7,land:false},
  ];
  const bluewater=[
    {id:'western-warm-current',region:1,x:109,y:939,habitat:'warm-current',radius:14},
    {id:'western-outer-bank',region:1,x:103,y:897,habitat:'outer-bank',radius:11},
    {id:'western-weed-line',region:1,x:126,y:866,habitat:'weed-line',radius:10},
    {id:'western-warm-shelf',region:1,x:154,y:925,habitat:'warm-shelf',radius:13},
    {id:'western-canyon',region:1,x:78,y:896,habitat:'canyon',radius:12},
  ];
  const waters=shores.concat(offshore.concat(bluewater).map(site=>{
    const [x,y]=geography.fromTownSurvey(site.region,site.x,site.y);
    return {...site,x,y};
  }));
  const validId=id=>Number.isSafeInteger(id)&&id>0;
  const boats=(state,world)=>(Array.isArray(state?.boats?.fleet)?state.boats.fleet:[])
    .filter(boat=>boat?.owner===state.uid&&boat.world===world&&classOf(boat.hull)&&
      validId(boat.id)&&Number.isInteger(boat.x)&&Number.isInteger(boat.y));
  const owned=(state,world,id)=>validId(id)?boats(state,world).find(boat=>boat.id===id):undefined;
  const active=(state,world)=>owned(state,world,state?.boats?.active);

  function launch(state,world,dock,berth,hullId) {
    const model=offers(dock).find(boat=>boat.id===hullId);
    if(!state?.uid||!model||
      !Array.isArray(berth)||berth.length!==4||!berth.every(Number.isInteger))return null;
    const fleet=Array.isArray(state.boats?.fleet)?state.boats.fleet:[];
    const [x,y,landX,landY]=berth;
    if(boats(state,world).some(boat=>boat.x===x&&boat.y===y))return null;
    const serial=validId(state.boats?.serial)?state.boats.serial:0;
    const id=fleet.reduce((max,boat)=>validId(boat?.id)?Math.max(max,boat.id):max,serial)+1;
    if(!validId(id))return null;
    const boat={id,owner:state.uid,world,hull:model.id,dock:dock.region,x,y,heading:0,
      land:[landX,landY],...(dock.bodyId?{bodyId:dock.bodyId}:{})};
    return {...state.boats,serial:id,active:state.boats?.active??null,fleet:[...fleet,boat]};
  }
  function purchase(state,world,dock,berth,hullId=hull) {
    const model=classOf(hullId);
    return model&&Number.isSafeInteger(state?.gold)&&state.gold>=model.price?launch(state,world,dock,berth,hullId):null;
  }
  const label=boat=>boat.charterId?'Chartered skiff':classOf(boat.hull).name+' '+boat.id;
  return Object.freeze({price,hull,skiff,riverboat,seaSpeed,classes,classOf,offers,docks,launchDocks,waters,boats,owned,active,launch,purchase,label});
})();
if(typeof module!=='undefined')module.exports=PersonalBoats;
