/* Character ownership, stable transactions, and riding rules. */
const Mounts = (() => {
  const PRICE = 650;
  const RUN_MULTIPLIER = 1.7;
  const breeds = typeof HorseCatalog === 'undefined' ? require('./horse_catalog') : HorseCatalog;
  const regional = ['brine-coast-cob','fenland-roan','orchard-chestnut','tideglass-grey',
    'cinder-draft','dune-runner','highwatch-black','northpass-fjord'];

  // The unnamed legacy Bay uses the same painted coat as its menu portrait.
  const coat = breed => breed === 'bay' ? regional[0] : breed;

  function regionalBreed(region) {
    return regional[region-1] || regional[0];
  }

  // Real elapsed time. The game calendar, sleep and restarts never roll stock.
  const EPOCH = Date.UTC(2026,11,28), VISIT = 48*60*60*1000;
  const schedule = ['prize','prize','redbank','prize','prize','lantern','prize','redbank'];
  const grades = {
    regional: {price:PRICE, multiplier:RUN_MULTIPLIER},
    prize: {price:15000, multiplier:1.85},
    redbank: {price:45000, multiplier:2, breed:'redbank-appaloosa'},
    lantern: {price:90000, multiplier:2.1, breed:'lantern-palomino'}
  };
  const same = (a,b) => a?.breed === b?.breed && a?.grade === b?.grade;
  const mod8 = n => (n % 8 + 8) % 8;

  function valid(horse) {
    if (!horse || typeof horse.breed !== 'string') return false;
    if (horse.grade === 'regional') return horse.breed === 'bay' || regional.includes(horse.breed);
    if (horse.grade === 'prize') return regional.includes(horse.breed);
    return horse.grade === 'redbank' && horse.breed === grades.redbank.breed ||
      horse.grade === 'lantern' && horse.breed === grades.lantern.breed;
  }

  function describe({ breed, grade }) {
    const label = (grade === 'prize' ? 'Prize ' : '') + (breed === 'bay' ? 'Bay riding horse' : breeds[breed]);
    return { ...grades[grade], breed, grade, label };
  }

  function market(now = Date.now()) {
    const slot = Math.floor((now-EPOCH)/VISIT), region = mod8(slot)+1;
    const grade = schedule[mod8(slot-Math.floor(slot/8))];
    return { ...describe({breed: grades[grade].breed || regionalBreed(region), grade}),
      region, endsAt: EPOCH + (slot+1)*VISIT };
  }

  // Region zero denotes Blackwake. Its surrounding terrain belongs to a public region.
  function stock(region, now = Date.now()) {
    if (!Number.isInteger(region) || region < 0 || region > 8) return [];
    const local = describe({breed:region ? regionalBreed(region) : 'bay',grade:'regional'});
    const visitor = market(now);
    return visitor.region === region ? [local, visitor] : [local];
  }

  function stall(region, index, now = Date.now()) {
    if (index !== 1) return {breed:region ? regionalBreed(region) : 'bay', grade:'regional'};
    const visitor = market(now);
    return region === visitor.region ? visitor : null;
  }

  function normalize(value) {
    // The top-level fields retain the selected mount for existing character controls.
    // Unknown saved records remain available for recovery, never for purchase or riding.
    const collection = [];
    const remember = horse => {
      if (!valid(horse) || !collection.some(h => same(h,horse))) collection.push(horse);
    };
    if (Array.isArray(value?.collection)) value.collection.forEach(remember);
    let active;
    if (value?.owned === true) {
      const breed=value.breed || 'bay';
      const grade=value.grade ?? (breed === grades.redbank.breed ? 'redbank' :
        breed === grades.lantern.breed ? 'lantern' : 'regional');
      active={breed,grade};
      if (!valid(active)) {
        const {collection: saved, ...unknown} = value;
        if (!collection.some(h=>same(h,active))) remember({...unknown,grade});
        active=collection.find(valid) ?? {breed:'bay',grade:'regional'};
      }
      remember(active);
    }
    active ??= collection.find(valid);
    return { owned:!!active, mounted: !!active && value?.mounted === true, ...active, collection };
  }

  function select(value, target) {
    const state = normalize(value);
    if (!valid(target) || !state.collection.some(h=>same(h,target)))
      return {ok:false, reason:'missing', state};
    return {ok:true, state:{...state, breed:target.breed, grade:target.grade}};
  }

  function buy(value, gold, region, quote, now = Date.now()) {
    const state = normalize(value);
    const offer = stock(region,now).find(h=>same(h,quote));
    if (!offer || offer.price !== quote.price || offer.endsAt !== quote.endsAt)
      return { ok:false, reason:'offer', state, gold };
    if (state.collection.some(h=>same(h,offer))) return {ok:false, reason:'owned',state,gold};
    if (!Number.isSafeInteger(gold) || gold < offer.price) return {ok:false,reason:'gold',state,gold};
    state.collection.push({breed:offer.breed,grade:offer.grade});
    return {ok:true, state:normalize(state), gold:gold-offer.price};
  }

  function canRide(context) {
    return context?.outdoors === true && !context.indoors && !context.dungeon &&
      !context.ship && !context.combat;
  }

  function dismount(value) {
    return { ...normalize(value), mounted: false };
  }

  function enforceContext(value, context) {
    return canRide(context) ? normalize(value) : dismount(value);
  }

  function toggle(value, context) {
    const state = normalize(value);
    if (!state.owned) return { ok: false, reason: 'horse', state };
    if (state.mounted) return { ok: true, state: dismount(state) };
    if (!canRide(context)) return { ok: false, reason: 'place', state };
    return { ok: true, state: { ...state, mounted: true } };
  }

  function speed(value, ordinarySpeed, runningSpeed, pace = 1, context) {
    if (value?.owned !== true || value.mounted !== true || !canRide(context)) return ordinarySpeed;
    const fraction = Number.isFinite(pace) ? Math.max(0, Math.min(1, pace)) : 0;
    const multiplier = context.road && valid(value) ? grades[value.grade].multiplier : RUN_MULTIPLIER;
    return runningSpeed * (1 - fraction) + runningSpeed * multiplier * fraction;
  }

  return { PRICE, RUN_MULTIPLIER, breeds, regionalBreed, coat, market, stock, stall, valid, same, describe,
    select, normalize, canRide, buy, dismount, enforceContext, toggle, speed };
})();
if (typeof module !== 'undefined') module.exports = Mounts;
