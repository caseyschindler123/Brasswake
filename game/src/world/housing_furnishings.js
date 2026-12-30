const HousingFurnishings = (() => {
  const item = (key, name, icon, price, shape = key) => ({key, name, icon, price, shape});
  const common = [
    item('cup', 'Wooden cup', 'draught', 8),
    item('stool', 'Stool', 'mat1', 20),
    item('chair', 'Chair', 'mat1', 32),
    item('rug', 'Woven rug', 'cloak', 45),
    item('chest', 'Wooden chest', 'chest', 55),
    item('shelf', 'Shelf', 'scroll', 60),
    item('bench', 'Bench', 'mat1', 65),
    item('table', 'Dining table', 'mat1', 90),
    item('desk', 'Writing desk', 'scroll', 120),
    item('bed', 'Bed', 'bed', 160),
    item('frame', 'Framed landscape', 'scroll', 48),
  ];
  const local = [
    item('tally-desk', 'Tallyport tally desk', 'scroll', 140, 'desk'),
    item('reed-basket', 'Brackwater reed basket', 'chest', 38, 'basket'),
    item('wool-rug', 'Haverly wool rug', 'cloak', 68, 'rug'),
    item('ford-bench', 'Four Fords traveller’s bench', 'mat4', 84, 'bench'),
    item('copper-lamp', 'Cinderwick copper lamp', 'mat5', 72, 'lamp'),
    item('bookstand', 'Kell bookstand', 'scroll', 88, 'shelf'),
    item('weather-chart', 'Highwatch weather chart', 'scroll', 74, 'frame'),
    item('seal-desk', 'Aldermoot seal desk', 'scroll', 175, 'desk'),
  ];
  const stone = [
    item('marble-plinth','Marble plinth','mat4',95,'plinth'),
    item('stone-bench','Carved stone bench','mat4',145),
    item('marble-fountain','Marble fountain','mat4',360,'fountain')
  ];
  const stock = region => local[region - 1] ? [...common, local[region - 1]] : [];
  const prize = item('p-exp-furnishing','The Porter’s Cup','draught',0,'cup');
  const catalogItem = key => key===prize.key ? prize : common.find(row => row.key === key) || local.find(row => row.key === key) || stone.find(row => row.key === key);
  const BAG_LIMIT = 60;
  const stackMaps = ['food', 'mats', 'scr', 'dyes', 'farmGoods', 'furniture', 'houseGoods'];
  const counters = ['meat', 'bandages', 'tonics', 'hints', 'runes', 'blessd', 'gscr', 'prepared'];
  const arrays = ['inv', 'deeds', 'pscr'];
  const paidKey=(store,key)=>store==='scr'||store==='prepared'||store==='gscr'?store+':'+(key||store):null;
  const held = (slot, source) => source.key ? slot[source.store]?.[source.key] : slot[source.store];
  const indexOf = (list, source) => {
    if (source.store === 'inv') return list.findIndex(value => value.id === source.key);
    if (source.store === 'deeds') return list.findIndex(value => value.uid === source.key);
    return source.index;
  };
  function take(slot, source, quantity) {
    const {store, key} = source;
    if (arrays.includes(store)) {
      const list = slot[store] || [];
      const index = indexOf(list, source), value = list[index];
      if (quantity !== 1 || !value || (store === 'inv' && (value.starterOwner || Object.values(slot.eq || {}).includes(value.id)))) return null;
      if (store === 'pscr' && JSON.stringify(value) !== source.signature) return null;
      list.splice(index, 1);
      return {store, value};
    }
    if (!(stackMaps.includes(store) && typeof key === 'string' && key && !Object.hasOwn(Object.prototype, key) ||
        counters.includes(store) && !key)) return null;
    const count = held(slot, source);
    if (!Number.isSafeInteger(count) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > count) return null;
    if(store==='scr'&&Object.values(slot.boats?.starterCharters||{}).some(c=>
      c?.owner===slot.uid && (c.scrolls?.[key]?.length||0)>count-quantity))return null;
    const costKey=paidKey(store,key), paid=costKey&&slot.marketCosts?.[costKey];
    const payload={store,key,quantity};
    if(paid){
      const n=Math.min(quantity,paid.count);
      payload.marketCost={count:n,basis:paid.basis};
      if((paid.count-=n)<=0)delete slot.marketCosts[costKey];
    }
    if (key) {
      if (quantity === count) delete slot[store][key];
      else slot[store][key] = count - quantity;
    } else slot[store] = count - quantity;
    return payload;
  }
  function receive(slot, payload, farmLimit) {
    if (!payload || typeof payload !== 'object') return false;
    const {store, value, key, quantity} = payload;
    if (arrays.includes(store)) {
      if (!value || typeof value !== 'object') return false;
      const list = slot[store] || [];
      if (store === 'inv' && (list.some(row => row.id === value.id))) return false;
      if (store === 'deeds' && list.some(row => row.uid === value.uid)) return false;
      (slot[store] ||= []).push(structuredClone(value));
      return true;
    }
    if (!(stackMaps.includes(store) && typeof key === 'string' && key && !Object.hasOwn(Object.prototype, key) ||
        counters.includes(store) && !key)) return false;
    const count = (held(slot, payload) || 0) + quantity;
    if (!Number.isSafeInteger(count) || !Number.isSafeInteger(quantity) || quantity < 1) return false;
    if (store === 'farmGoods' && Object.values(slot.farmGoods || {}).reduce((total, n) => total + n, 0) + quantity > farmLimit) return false;
    if (store === 'houseGoods' && Object.values(slot.houseGoods || {}).reduce((total, n) => total + n, 0) + quantity > BAG_LIMIT) return false;
    if(payload.marketCost){
      const costKey=paidKey(store,key), prior=slot.marketCosts?.[costKey];
      const {count:n,basis}=payload.marketCost;
      if(!costKey||!Number.isSafeInteger(n)||n<=0||n>quantity||!Number.isSafeInteger(basis)||basis<1||
          !Number.isSafeInteger(n+(prior?.count||0)))return false;
      (slot.marketCosts||={})[costKey]={count:n+(prior?.count||0),basis:Math.min(basis,prior?.basis??basis)};
    }
    if (key) (slot[store] ||= {})[key] = count;
    else slot[store] = count;
    return true;
  }
  const version = 1;
  const newHouse = () => ({v:version, pieces:[]});
  const pieces = home => Array.isArray(home?.furnishings?.pieces) ? home.furnishings.pieces : [];
  const editable = home => !home?.furnishings || home.furnishings.v === version;
  const withPieces = (home, list) => ({...home, furnishings:{v:version, legacyFit:!home.furnishings, ...home.furnishings, pieces:list}});
  const editableBy = (piece, uid) => !piece.owner || piece.owner === uid;
  const recovery = world => Array.isArray(world.householdRecovery) ? world.householdRecovery : [];
  function linked(list, id) {
    const included = new Set([id]);
    for (let size = 0; size !== included.size;) {
      size = included.size;
      for (const piece of list) if (included.has(piece.transform?.parent)) included.add(piece.id);
    }
    return list.filter(piece => included.has(piece.id));
  }
  return {stock, stone, catalogItem, stackMaps, counters, take, receive, newHouse, pieces, editable, withPieces, editableBy, recovery, linked};
})();
if (typeof module !== 'undefined') module.exports = HousingFurnishings;
