/* One symbol catalogue for street signs and remembered map businesses. */
const ServicePlaces=(()=>{
  const types={
    smith:{name:'Blacksmith',path:'M2 6H22V10H18Q17 15 13 15V18H17V20H6V18H10V15Q8 14 8 11Q4 11 2 6ZM8 10H18'},
    jeweler:{name:'Jeweler',path:'M3 9L7 4H17L21 9L12 20ZM3 9H21M8 9L12 4L16 9L12 20Z'},
    books:{name:'Bookseller',path:'M12 6Q7 3 2 5V18Q7 16 12 20Q17 16 22 18V5Q17 3 12 6V20'},
    fishmonger:{name:'Fishmonger',path:'M2 12Q9 2 17 10L22 6V18L17 14Q9 22 2 12ZM7 11H7.5M11 7L10 4L15 6'},
    carpenter:{name:'Carpenter',path:'M4 12V20M20 12V20M4 16H20M3 12H21V15H3ZM6 12V5H18V12M6 8H18'},
    market:{name:'Market',path:'M2 10L5 4H19L22 10Q20 14 17 11Q14 14 12 11Q9 14 7 11Q4 14 2 10ZM5 13V20H19V13M5 16H19M9 4L7 10M15 4L17 10'},
    tools:{name:'Tools',path:'M4 20L15 8M11 5L14 2L22 10L19 13ZM3 17L6 20'},
    mason:{name:'Stonemason',path:'M2 5H22V19H2ZM2 12H22M12 5V12M7 12V19M17 12V19'},
    clothier:{name:'Clothier',path:'M3 7L9 3Q12 10 15 3L21 7L19 12L16 10V21H8V10L5 12Z'},
    stationer:{name:'Stationer',path:'M12 6Q7 3 2 5V18Q7 16 12 20Q17 16 22 18V5Q17 3 12 6V20'},
    printer:{name:'Printer',path:'M12 6Q7 3 2 5V18Q7 16 12 20Q17 16 22 18V5Q17 3 12 6V20'},
    dye:{name:'Dye Merchant',path:'M3 7L9 3Q12 10 15 3L21 7L19 12L16 10V21H8V10L5 12Z'},
    mapSeller:{name:'Map Seller',path:'M2 5L9 3L15 6L22 4V19L15 21L9 18L2 20ZM9 3V18M15 6V21'},
    ferry:{name:'Ferry',path:'M3 6H21L17 2M21 18H3L7 22M5 11H19L17 14H7Z'},
    boat:{name:'Boat Seller',path:'M12 2V15H3L6 20H18L21 15H12M14 5L20 12H14ZM9 6L5 12H9Z'},
    weaponsmith:{name:'Weaponsmith',path:'M4 20L9 15M6 12L12 18M8 14L17 3H21V7L10 16'},
    armorer:{name:'Armorer',path:'M3 6L8 3Q12 10 16 3L21 6L18 11V20H6V11ZM7 10L12 13L17 10'},
    fletcher:{name:'Fletcher',path:'M6 3Q24 12 6 21ZM3 12H22L19 9M22 12L19 15'},
    farm:{name:'Farm Supplier',path:'M12 22V6M12 16Q5 16 5 10Q12 10 12 16ZM12 12Q19 12 19 6Q12 6 12 12ZM12 8Q6 6 9 2Q13 3 12 8Z'},
    nursery:{name:'Nursery Keeper',path:'M12 22V13Q12 3 22 3Q22 13 12 13Q2 13 2 6Q12 6 12 13Z'},
    apothecary:{name:'Apothecary',path:'M8 3H16M10 4V10L4 19Q4 21 6 21H18Q20 21 20 19L14 10V4M8 14H16'},
    baker:{name:'Baker',path:'M3 14Q3 5 12 5T21 14V18H3ZM8 6L10 10M13 6L15 10'},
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
    guild:['Circle teaching', 'Trial marks'], cartographer:['Consult local charts', 'Buy regional maps'], dojo:['Lessons and sparring'],
    architect:['Buy local building blueprints'],
    civic:['Speak to the keeper', 'Visit the upper rooms'], stable:['Buy a horse'],
  };
  function typeFor(b){if(b.homesteadId)return null;return b.tradeTypes?.[0]||(b.cartographer?'cartographer':b.hall?'dojo':b.civic?'civic':b.slot==='stable'&&!b.stalls?null:types[b.slot]?b.slot:null);}
  function inspect(place){
    const {id,name,type,r}=place;
    const services=place.roles||place.building?.tradeNames||[];
    const items=name==='City Workshop'&&!services.length?['Local workshop premises']:offerings[type]||[];
    return {id,name,type,r,services:[...new Set([...services,...items])]};
  }
  function html(type){const def=types[type];return def?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${def.path}"/></svg>`:'';}
  function paint(g,type,x,y,size){const def=types[type];if(!def)return;g.save();g.translate(x,y);g.scale(size/24,size/24);g.lineWidth=1.8;g.lineJoin='round';g.lineCap='round';g.stroke(new Path2D(def.path));g.restore();}
  return {types,typeFor,inspect,html,paint};
})();
if(typeof module!=='undefined')module.exports=ServicePlaces;
