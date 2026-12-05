/* One symbol catalogue for street signs and remembered map businesses. */
const ServicePlaces=(()=>{
  const types={
    shop:{name:'Provisioner',path:'M5 8h14l-1 13H6L5 8zm3 0V5a4 4 0 018 0v3'},
    bank:{name:'Bank',path:'M12 3v17m-5 1h10M4 6h16M4 6l-3 8h6L4 6zm16 0-3 8h6l-3-8z'},
    tavern:{name:'Tavern',path:'M5 5h11v15H5V5zm11 3h3a3 3 0 010 6h-3M5 3h11M9 8v9m4-9v9'},
    work:{name:'Workshop',path:'M3 9h18l-5 5H9l-2 4h11v3H4v-3l3-5-4-4zm7-6h9v6h-9V3z'},
    healer:{name:'Healer',path:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z'},
    casino:{name:'Card room',path:'M7 5l-4 1 2 15 11-2M9 3h12v15H9zM15 6l3 4-3 4-3-4z'},
    guild:{name:'Guildhall',path:'M5 3h14v9c0 5-7 9-7 9s-7-4-7-9V3zm3 6h8m-4-4v11'},
    cartographer:{name:'Map room',path:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7zm0 6v8m-4-4h8'},
    dojo:{name:'Dojo',path:'M5 3l14 18m0-18L5 21M3 15l6 5m6 0l6-5'},
    civic:{name:'Civic hall',path:'M17 13V3H5v15h6M5 3a2 2 0 1 0 0 4m3 1h6m-6 4h4m7 4a3 3 0 1 0-6 0 3 3 0 0 0 6 0zm-5 2-1 4 3-1 3 1-1-4'},
    architect:{name:'Architect',path:'M4 14l8-6 8 6M7 12v8h10v-8M8 12l4-9 4 9m-7-2h6'},
    stable:{name:'Stable',path:'M6 4v8a6 6 0 0012 0V4h-4v8a2 2 0 01-4 0V4H6zm1 3h2m-2 4h2m6-4h2m-2 4h2'},
  };
  const offerings = {
    shop:['Buy and sell goods'], bank:['Deposit and withdraw gold', 'Store belongings'], tavern:['Talk to the keeper', 'Guest rooms'],
    work:['Craft and enchant equipment'], healer:['Treatment and draughts', 'Recovery ward'], casino:["Brasswake Hold'em", 'Blackjack', 'Wheel', 'MB-800 and MB-820 Mastery at the poker dealer'],
    guild:['Company business', 'Trial marks'], cartographer:['Consult local charts', 'Buy regional maps'], dojo:['Lessons and sparring'],
    architect:['Buy local building blueprints'],
    civic:['Speak to the keeper', 'Visit the upper rooms'], stable:['Buy a horse'],
  };
  function typeFor(b){return b.cartographer?'cartographer':b.hall?'dojo':b.civic?'civic':b.slot==='stable'&&!b.stalls?null:types[b.slot]?b.slot:null;}
  function inspect(place){
    const {id,name,type,r}=place;
    return {id,name,type,r,services:name==='City Workshop'?['Local workshop premises']:(offerings[type]||[]).slice()};
  }
  function html(type){const def=types[type];return def?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${def.path}"/></svg>`:'';}
  function paint(g,type,x,y,size){const def=types[type];if(!def)return;g.save();g.translate(x,y);g.scale(size/24,size/24);g.lineWidth=1.8;g.lineJoin='round';g.lineCap='round';g.stroke(new Path2D(def.path));g.restore();}
  return {types,typeFor,inspect,html,paint};
})();
if(typeof module!=='undefined')module.exports=ServicePlaces;
