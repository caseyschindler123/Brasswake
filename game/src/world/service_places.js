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
    dojo:{name:'Monastery'},
    civic:{name:'Civic hall'},
    architect:{name:'Architect'},
    stable:{name:'Stable'},
  };
  // Keep the actual trade here. Staff names belong to the counter.
  const offerings = {
    bank:'Deposit and withdraw gold|Store belongings', books:'Buy tomes and field pages|Trade technique pages',
    smith:'Buy weapons and armor', jeweler:'Trade jewelry and collectibles',
    fishmonger:'Buy fish and fishing tackle', carpenter:'Carpentry supplies', tools:'Tools and materials',
    mason:'Stonework', market:'Browse the market stalls', clothier:'Clothing', stationer:'Crafting materials',
    printer:'Printing', dye:'Cloth dyes', mapSeller:'Buy regional maps',
    shop:'Buy provisions and supplies', tavern:'Food and lodging',
    work:'Craft and enchant equipment', healer:'Get treatment|Buy medicines',
    casino:'Play poker, blackjack or the wheel', guild:'Circle lessons and trials',
    cartographer:'Consult charts and buy maps', dojo:'Train and spar',
    architect:'Buy building plans', stable:'Buy a horse'
  };
  function typeFor(b){if(b.homesteadId)return null;return b.tradeTypes?.[0]||(b.cartographer?'cartographer':b.hall?'dojo':b.civic?'civic':b.slot==='stable'&&!b.stalls?null:types[b.slot]?b.slot:null);}
  function inspect(place){
    const {id,name,type,r}=place;
    const kinds=place.types?.length?place.types:[type];
    const services=kinds.flatMap(kind=>offerings[kind]?.split('|')||[]);
    const board=type==='bank'&&r>=1&&r<=8?(r===1?'harbor-bank':'bank-'+r):null;
    return {id,board,name:name.replace(/^Bank · /,'').replace(/^Harbour Counting House$/,'Harbor Counting House'),
      type,types:kinds,r,services:[...new Set(services)]};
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
