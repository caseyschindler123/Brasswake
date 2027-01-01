/* One symbol catalogue for street signs and remembered map businesses. */
const ServicePlaces=(()=>{
  const types={
    smith:{name:'Blacksmith'},
    jeweler:{name:'Jeweler'},
    books:{name:'Bookseller'},
    fishmonger:{name:'Fishmonger'},
    carpenter:{name:'Carpenter'},
    market:{name:'Market'},
    tools:{name:'Tools'},
    mason:{name:'Stonemason'},
    clothier:{name:'Clothier'},
    stationer:{name:'Stationer'},
    printer:{name:'Printer'},
    dye:{name:'Dye Merchant'},
    mapSeller:{name:'Map Seller'},
    ferry:{name:'Ferry'},
    boat:{name:'Boat Seller'},
    weaponsmith:{name:'Weaponsmith'},
    armorer:{name:'Armorer'},
    fletcher:{name:'Fletcher'},
    farm:{name:'Farm Supplier'},
    nursery:{name:'Nursery Keeper'},
    apothecary:{name:'Apothecary'},
    baker:{name:'Baker'},
    shop:{name:'Provisioner'},
    bank:{name:'Bank'},
    tavern:{name:'Tavern'},
    work:{name:'Workshop'},
    healer:{name:'Healer'},
    casino:{name:'Card room'},
    guild:{name:'Guildhall'},
    cartographer:{name:'Map room'},
    dojo:{name:'Dojo'},
    civic:{name:'Civic hall'},
    architect:{name:'Architect'},
    stable:{name:'Stable'},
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
    return {id,name,type,types:place.types,r,services:[...new Set([...services,...items])]};
  }
  // Row-major crops in the authored shop atlas. Keep order independent of the catalogue.
  const signs='smith jeweler books fishmonger carpenter market tools mason clothier stationer printer dye mapSeller ferry boat weaponsmith armorer fletcher farm nursery apothecary baker shop bank tavern work healer casino guild cartographer dojo civic architect stable'.split(' ');
  const sheet='venues/shop-signs.webp';
  function cell(type){
    const i=signs.indexOf(type);
    return i<0?null:[i%6,Math.floor(i/6)];
  }
  function image(doc,type){
    const [x,y]=cell(type)||cell('shop'),icon=doc.createElement('i');
    icon.className='service-emblem';
    icon.setAttribute('aria-hidden','true');
    icon.style.backgroundImage='url("art/'+sheet+'")';
    icon.style.backgroundPosition=(x*20)+'% '+(y*20)+'%';
    return icon;
  }
  return {types,typeFor,inspect,cell,image,sheet,metres:.96};
})();
if(typeof module!=='undefined')module.exports=ServicePlaces;
