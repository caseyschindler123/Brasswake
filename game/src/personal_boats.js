const PersonalBoats = (() => {
  const price = 15;
  const hull = 'coastal-skiff';
  const docks = [
    [1,240,950,0,-1,'pier-skerry',232,931],
    [2,635,1092,0,1,'reed-cove',641,1101],
    [3,551,853,0,1,'shell-beach',558,862],
    [4,210,717,-1,0,'gravel-bar',200,718],
    [5,38,504,-1,0,'black-sand-islet',27,502],
    [6,682,463,1,0,'shingle-reef',695,466],
    [7,630,102,-1,0,'offshore-rocks',630,92],
    [8,215,311,0,-1,'harbour-garden',198,309],
  ].map(([region,x,y,dx,dy,id,ox,oy])=>({region,x,y,dx,dy,id,ox,oy}));
  const localHabitats=['salt-cove','brackish-inlet','salt-cove','salt-cove','salt-reef','salt-reef','deep-offshore','salt-cove'];
  const shores=docks.map((d,i)=>({id:d.id,region:d.region,x:d.ox,y:d.oy,habitat:localHabitats[i],radius:5,land:i!==5&&i!==6}));
  const offshore=[
    {id:'west-tallyport-shelf',region:1,x:143,y:904,habitat:'deep-offshore',radius:10,land:false},
    {id:'highwatch-outer-shelf',region:7,x:650,y:35,habitat:'deep-offshore',radius:12,land:false},
    {id:'brackwater-south-reef',region:2,x:632,y:1133,habitat:'salt-reef',radius:8,land:false},
    {id:'east-kell-reef',region:6,x:751,y:461,habitat:'salt-reef',radius:7,land:false},
  ];
  const waters=shores.concat(offshore);
  const boats = (state, world) => (Array.isArray(state?.boats?.fleet) ? state.boats.fleet : [])
    .filter(b=>b?.owner===state.uid&&b.world===world&&b.hull===hull&&
      Number.isSafeInteger(b.id)&&b.id>0&&Number.isInteger(b.x)&&Number.isInteger(b.y));
  const active = (state, world) => boats(state,world).find(b=>b.id===state.boats.active);
  function purchase(state, world, dock, berth) {
    if(!state.uid||!berth||state.gold<price)return null;
    const fleet=boats(state,world);
    const id=Math.max(0,...fleet.map(b=>b.id),Number.isSafeInteger(state.boats?.serial)?state.boats.serial:0)+1;
    const [x,y,landX,landY]=berth;
    const boat={id,owner:state.uid,world,hull,dock:dock.region,x,y,heading:0,land:[landX,landY]};
    return {serial:id,active:state.boats?.active??null,fleet:[...fleet,boat]};
  }
  const label = boat => 'Skiff '+boat.id;
  return {price,hull,docks,waters,boats,active,purchase,label};
})();
if(typeof module!=='undefined')module.exports=PersonalBoats;
