/* Starter charter terms and accounting. The caller owns the save transaction. */
const BoatCharters = (() => {
  const boats = typeof PersonalBoats === 'undefined' ? require('./personal_boats') : PersonalBoats;
  const limit = 4;
  const fee = 15;
  const whole = value => Number.isSafeInteger(value) && value >= 0;
  const token = value => typeof value === 'string' && /^[a-z0-9][a-z0-9:_.-]{0,159}$/i.test(value);
  const home = boats.docks[0];

  function legacyContract(actor, world) {
    const record = actor?.boats?.starterCharters?.[world];
    return record?.owner === actor?.uid && record?.world === world && record?.version === 1 ? record : null;
  }

  function contract(actor, world) {
    const record = actor?.boats?.flatCharters?.[world];
    return record?.owner === actor?.uid && record?.world === world && record?.version === 2
      ? record : legacyContract(actor, world);
  }

  const offer = (actor, world, dock) => !!actor?.uid && whole(world) && dock?.id === home.id &&
    (contract(actor, world)?.returned ?? true);

  function start(actor, world, dock, berth) {
    if (!offer(actor, world, dock) || !whole(actor.gold) || actor.gold < fee) return null;
    const fleet = boats.launch(actor, world, dock, berth, boats.hull);
    if (!fleet) return null;
    const boat = fleet.fleet.at(-1);
    const id = 'starter-charter:' + boat.id;
    boat.charterId = id;
    const record = {version:2,id,owner:actor.uid,world,boatId:boat.id,dockId:dock.id,berth:[...berth],
      reservations:[],fee,returned:false};
    actor.boats = {...fleet,flatCharters:{...fleet.flatCharters,[world]:record}};
    actor.gold -= fee;
    return boat;
  }

  function active(actor, world, boatId) {
    const record = contract(actor, world);
    return record && !record.returned && (boatId == null || record.boatId === boatId) &&
      boats.owned(actor,world,record.boatId)?.charterId === record.id ? record : null;
  }

  function remaining(actor, world, boatId) {
    const record = active(actor, world, boatId);
    return record ? Math.max(0, limit - record.reservations.length) : null;
  }

  function origin(actor, world, boatId, castId) {
    const record = legacyContract(actor, world);
    return record && record.boatId === boatId && record.reservations.includes(castId)
      ? {charterId:record.id,castId} : null;
  }

  function reserved(actor, world, boatId, castId) {
    return !!active(actor, world, boatId)?.reservations.includes(castId);
  }

  function reserveCast(actor, world, boatId, castId) {
    const boat = boats.owned(actor,world,boatId);
    if (!boat?.charterId) return {ok:true,origin:null};
    const record = active(actor,world,boatId);
    if (!record || !token(castId)) return {ok:false,reason:'charter'};
    if (!record.reservations.includes(castId)) {
      if (record.reservations.length >= limit) return {ok:false,reason:'expired'};
      record.reservations.push(castId);
    }
    return {ok:true,origin:origin(actor,world,boatId,castId)};
  }

  function finish(actor, world, boatId) {
    const record = active(actor,world,boatId);
    if (!record || actor.boats.active === boatId) return false;
    const cargo = typeof BoatCargo === 'undefined' ? require('./boat_cargo') : BoatCargo;
    const casts = typeof FishingCast === 'undefined' ? require('./fishing_cast') : FishingCast;
    const hold = cargo.view(actor,world,boatId);
    if (!hold || hold.pending || hold.entries.length || casts.get(actor,world)?.context?.boatId === boatId) return false;
    // The scene confirms access at the issuing dock.
    actor.boats.fleet = actor.boats.fleet.filter(boat => boat.id !== boatId ||
      boat.owner !== actor.uid || boat.world !== world);
    record.returned = true;
    return true;
  }

  function returnSlip(actor, world) {
    const record = active(actor,world);
    if (!record) return null;
    const [x,y,a,b] = record.berth;
    return {id:record.boatId,hull:boats.hull,x,y,land:[a,b],heading:0};
  }

  function quoteSale(actor, world, source, grossGold) {
    if (!whole(grossGold)) return null;
    if (!source) return {gross:grossGold,share:0,net:grossGold,revision:0};
    const record = legacyContract(actor,world);
    if (!record || record.id !== source.charterId || !record.reservations.includes(source.castId) ||
        !whole(record.remainder) || record.remainder >= 4) return null;
    const quarters = grossGold % 4 + record.remainder;
    const share = Math.floor(grossGold / 4) + Math.floor(quarters / 4);
    return {gross:grossGold,share,net:grossGold-share,revision:record.sales.length};
  }

  function settleSale(actor, world, source, saleId, grossGold, quotedRevision) {
    const quote = quoteSale(actor,world,source,grossGold);
    if (!quote || quote.revision !== quotedRevision) return null;
    if (!source) return quote;
    const record = legacyContract(actor,world);
    if (!token(saleId) || record.sales.includes(saleId)) return null;
    record.remainder = (grossGold % 4 + record.remainder) % 4;
    record.sales.push(saleId);
    return quote;
  }

  function batchQuote(actor, world, lines) {
    const record = legacyContract(actor,world);
    let gross = 0, share = 0, quarters = record?.remainder || 0;
    for (const line of lines) {
      if (!quoteSale(actor,world,line.source,line.gold) || !whole(gross+line.gold)) return null;
      gross += line.gold;
      if (line.source) {
        share += Math.floor(line.gold / 4);
        quarters += line.gold % 4;
      }
    }
    share += Math.floor(quarters / 4);
    return {gross,share,net:gross-share,revision:record?.sales.length || 0};
  }

  function scrollLots(actor, world, key) {
    return legacyContract(actor,world)?.scrolls?.[key] || [];
  }
  function receiveScroll(actor, world, key, source, id) {
    const record = legacyContract(actor,world);
    if (!record || !source || !quoteSale(actor,world,source,0) || !token(key) || !token(id)) return false;
    const lots = record.scrolls ||= {};
    (lots[key] ||= []).push({source,id});
    return true;
  }

  function useScroll(actor, world, key) {
    const lots = scrollLots(actor,world,key);
    if (lots.length >= actor.scr[key]) lots.shift();
  }

  function moveScroll(actor, world, key, id) {
    const lots = scrollLots(actor,world,key);
    const at = lots.findIndex(lot=>lot.id===id);
    if (at<0 || !actor.scr?.[key]) return false;
    lots.splice(at,1);
    if (!--actor.scr[key]) delete actor.scr[key];
    return true;
  }

  return Object.freeze({limit,fee,contract,offer,start,active,remaining,origin,reserved,reserveCast,finish,returnSlip,quoteSale,settleSale,batchQuote,
    scrollLots,receiveScroll,useScroll,moveScroll});
})();

if (typeof module !== 'undefined') module.exports = BoatCharters;
