/* Expedition ownership and save rules. Mutations are staged on a disposable household draft. */
const PilgrimageExpeditions = (() => {
  const content = typeof PilgrimageExpeditionContent === 'undefined'
    ? require('./pilgrimage_expeditions_content') : PilgrimageExpeditionContent;
  const dungeonRules = () => typeof Dungeons === 'undefined' ? require('./dungeons') : Dungeons;
  const VERSION = 1;
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  const fields = Object.freeze({
    f01: { leaf: 1, variant: 0, firsthand: true, sourceLabel: 'Lake cove',
      drawing: 'A ring with an opening at the bottom, one upright stroke and two short curves below.' },
    'f01-copy': { leaf: 1, variant: 1, lead: true, sourceLabel: 'Gatehouse wheel',
      drawing: 'A broken ring with INLET above it. The centre of the mark is worn away.' },
    f02: { leaf: 2, variant: 0, firsthand: true, sourceLabel: 'Dreamveil experience',
      drawing: 'A bell hangs in a ring that opens at the foot. The sketch shows the end of a beam.' },
    'f02-copy': { leaf: 2, variant: 1, lead: true, sourceLabel: 'Archive terrace',
      drawing: 'An open ring on a beam tagged SHELTER. The cut through the clapper is worn.' },
    f03: { leaf: 3, variant: 0, firsthand: true, sourceLabel: 'Dry terraces',
      drawing: 'A hoof print in baked clay and three worn edges of a ring around it.' },
    'f03-copy': { leaf: 3, variant: 1, lead: true, sourceLabel: 'Cooling Works yard tag',
      drawing: 'A split board stamped STILE above the top of a hoof. The lower cuts are missing.' },
    f04: { leaf: 4, variant: 0, sourceLabel: 'Reid Wagner' },
    'f04-copy': { leaf: 4, variant: 1, sourceLabel: 'Archive bench' },
    f05: { leaf: 5, variant: 0, sourceLabel: 'Gus Harrow' },
    'f05-copy': { leaf: 5, variant: 1, sourceLabel: 'Monastery noticeboard' },
    f06: { leaf: 6, variant: 0, sourceLabel: 'Offering slab',
      drawing: 'An open ring above a row of hands. There is space under each hand for a name.' },
    f07: { leaf: 7, variant: 0, sourceLabel: 'Foundry work tag' },
    'f07-copy': { leaf: 7, variant: 0, sourceLabel: 'Monastery noticeboard' },
    f08: { leaf: 8, variant: 0, sourceLabel: 'Repair book' },
    'f08-copy': { leaf: 8, variant: 1, sourceLabel: 'Bench fold' },
    f09: { leaf: 9, variant: 0, sourceLabel: 'Trophy displays',
      drawing: 'Eight rings laid over one another reveal the inside edge of a collar and a single gap.' },
    f10: { leaf: 10, variant: 0, sourceLabel: 'Coliseum steward' },
    'f10-copy': { leaf: 10, variant: 1, sourceLabel: 'Steward’s note' },
    f11: { leaf: 11, variant: 0, sourceLabel: 'Shrine bench',
      drawing: 'A weathered circle interrupted by three round impressions.' },
    f12: { leaf: 12, variant: 0, sourceLabel: 'Lower works' },
    'f12-closed': { leaf: 12, variant: 1, sourceLabel: 'Lower works' },
  });
  const activitySources = Object.freeze({
    fishing: ['fish-bellwater-tench', 'f01'], vision: ['dreamveil', 'f02'], taming: ['courser', 'f03'],
  });
  const wheels = ['Wave', 'Hoof', 'Bell', 'Leaf', 'Eye', 'Flame'];
  const seasonsDate = value => value && seasons.includes(value.season) &&
    Number.isSafeInteger(value.year) && value.year >= 1 && Number.isInteger(value.day) &&
    value.day >= 1 && value.day <= 10 ? { season:value.season, day:value.day, year:value.year } : null;
  const localDate = value => typeof value === 'string' && /^\d{1,4}-\d{1,2}-\d{1,2}$/.test(value);
  const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
  const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  const token = value => typeof value === 'string' && /^[a-z0-9][a-z0-9:_.-]{0,255}$/i.test(value) &&
    !Object.hasOwn(Object.prototype, value);
  const failure = reason => ({ ok:false, reason });
  const regional = region => Number.isInteger(region) ? content.regions[region - 1] || null : null;
  const field = source => Object.hasOwn(fields, source) ? fields[source] : null;
  const leafId = source => field(source)?.leaf;
  const hasLeaf = (shared, leaf) => !!shared.leaves[leaf]?.length;
  const hasSource = (shared, source) => shared.leaves[leafId(source)]?.some(entry => entry.source === source) === true;
  const anyForm = shared => [1, 2, 3].some(leaf => hasLeaf(shared, leaf));
  const firsthand = leaf => 'f0' + leaf;

  function authorOf(value) {
    const name = text(value?.name, 80);
    if (!name) return null;
    return token(value.uid) ? { uid:value.uid, name } : { name };
  }
  function attribution(value) {
    const author = authorOf(value?.author);
    if (!author) return null;
    const date = seasonsDate(value.date ?? value.calendar);
    const place = text(value.place, 120);
    return { author, ...(date && {date}), ...(place && {place}) };
  }
  function entryOf(source, value) {
    const by = attribution(value);
    return field(source) && by ? { source, ...by } : null;
  }
  function placementOf(value) {
    if (!token(value?.homeId) || !token(value.surfaceId) || !Number.isInteger(value.floor) ||
        value.floor < 0 || value.floor > 7) return null;
    return { homeId:value.homeId, floor:value.floor, surfaceId:value.surfaceId };
  }
  const awardKey = id => token(id) || typeof id==='string' && /^meeting:[\w:.-]{1,310}$/.test(id);
  const placementKey = p => JSON.stringify([p.homeId, p.floor, p.surfaceId]);
  function hasLegacyVault(player, region) {
    const trophy = player?.dungeonTrophies?.[region];
    return text(trophy, 100) !== '' || trophy === true || player?.dungeons?.[region]?.claimed?.vault === true;
  }
  function normalize(value, legacyPlayer) {
    const saved = value?.v === VERSION ? value : {};
    const arrived = Array.isArray(saved.arrived) ? saved.arrived.slice(0, 3) : [];
    const visit = typeof saved.visit === 'object' && Number.isSafeInteger(saved.visit?.number) && saved.visit.number > 0
      ? { number:saved.visit.number, floor:[0, 1, 2].includes(saved.visit.floor) ? saved.visit.floor : 0,
        recovered:saved.visit.recovered === true } : null;
    const sequence = Number.isSafeInteger(saved.sequence) && saved.sequence >= 0 ? saved.sequence : 0;
    const read = Object.fromEntries(Array.from({length:12}, (_, index) => index + 1)
      .filter(id => saved.read?.[id] === true).map(id => [id, true]));
    return {
      v:VERSION, owner:token(legacyPlayer?.uid) ? legacyPlayer.uid : token(saved.owner) ? saved.owner : null,
      approach:Object.fromEntries(content.regions.filter(item => saved.approach?.[item.region] === true)
        .map(item => [item.region, true])),
      read, last:read[saved.last] === true && Number.isInteger(saved.last) ? saved.last : null,
      sequence:Math.max(sequence, visit?.number || 0), visit,
      arrived:[0, 1, 2].map(floor => arrived[floor] === true),
      exerciseDraft:typeof saved.exerciseDraft === 'string' ? saved.exerciseDraft.slice(0, 4000) : '',
      rematchDay:localDate(saved.rematchDay) ? saved.rematchDay : null,
      smithDay:localDate(saved.smithDay) ? saved.smithDay : null,
      effects:Array.isArray(saved.effects) ? saved.effects.slice(-32).filter(record => token(record?.encounter) && Array.isArray(record.ids))
        .map(record => ({ encounter:record.encounter, ids:[...new Set(record.ids.slice(0, 6))].filter(id => Object.hasOwn(combatKinds, id)) })) : [],
    };
  }

  function allLegacyFish(player, worldKey) {
    const fish = 'fish-bellwater-tench';
    const records = player.fishingRecords;
    if (records?.owner === player.uid && records.v === 1) {
      const key = worldKey == null ? records.legacyWorld : String(worldKey);
      if (records.worlds?.[key]?.tallies?.[fish]?.landed > 0) return true;
      if (records.legacyWorld === key && records.historical?.[fish] > 0) return true;
    }
    return player.fishlog?.['Bellwater Tench'] > 0;
  }
  function normalizeWorld(value, legacyWorld, worldKey) {
    const saved = value?.v === VERSION ? value : {};
    const slots = Array.isArray(legacyWorld?.slots) ? legacyWorld.slots.slice(0, 5).filter(object) : [];
    const occupied = new Set();
    const trophies = {};
    for (const {region} of content.regions) {
      const stored = saved.trophies?.[region];
      const previous = slots.find(slot => hasLegacyVault(slot, region));
      if (!object(stored) && !previous) continue;
      const author = authorOf(stored?.author ?? previous);
      const day = localDate(stored?.day) ? stored.day : null;
      const placement = placementOf(stored?.placement);
      let usablePlacement = null;
      if (placement && !occupied.has(placementKey(placement)) &&
          (!Array.isArray(legacyWorld?.homes) || legacyWorld.homes.some(home => home?.id === placement.homeId))) {
        usablePlacement = placement;
        occupied.add(placementKey(placement));
      }
      trophies[region] = { author, day, placement:usablePlacement, legacy:!stored || stored.legacy === true };
    }

    const leaves = {};
    for (const [source, def] of Object.entries(fields)) {
      const candidates = saved.leaves?.[def.leaf];
      if (!Array.isArray(candidates)) continue;
      const entries = candidates.slice(0, 3).map(entry => entryOf(entry?.source, entry))
        .filter(entry => entry && leafId(entry.source) === def.leaf);
      const unique = new Map();
      for (const entry of entries) if (!unique.has(entry.source)) unique.set(entry.source, entry);
      if (unique.size) leaves[def.leaf] = [...unique.values()];
    }
    const ordered = Array.isArray(saved.order) ? saved.order.slice(0, 12) : [];
    const order = [...new Set([...ordered, ...Object.keys(leaves).map(Number)])]
      .filter(id => Number.isInteger(id) && leaves[id]?.length);
    const titleAuthor = authorOf(saved.title?.author);
    const title = awardKey(saved.title?.awardId) && titleAuthor?.uid
      ? { awardId:saved.title.awardId, author:titleAuthor } : null;
    const signature = ['name', 'blank'].includes(saved.workshop?.signature) ? saved.workshop.signature : null;
    const workshop = signature && authorOf(saved.workshop?.author) &&
      ['independent', 'assisted'].includes(saved.workshop.mode)
      ? { ...entryOf('f07', saved.workshop), mode:saved.workshop.mode, signature,
          fitted:saved.workshop.fitted === true } : null;
    if (workshop) delete workshop.source;
    const safe = saved.challenge || {};
    const unlocked = !!(saved.unlocked && workshop?.fitted && leaves[11]?.length);
    const inside = unlocked && safe.entered === true;
    const victory = inside ? entryOf('f12', safe.victory) : null;
    const challenge = {
      entered:inside, bypass:inside && safe.bypass === true,
      repair:inside ? entryOf('f07', safe.repair) : null,
      bench:inside && safe.bench === true, victory,
      prizeClaimed:!!victory && safe.prizeClaimed === true,
      spill:!!victory && ['open', 'closed'].includes(safe.spill) ? safe.spill : null,
      revisions:[],
    };
    if (victory && Array.isArray(safe.revisions)) {
      challenge.revisions = safe.revisions.slice(-64).filter(row => ['open', 'closed'].includes(row?.setting))
        .map(row => ({ ...entryOf(row.setting === 'open' ? 'f12' : 'f12-closed', row), setting:row.setting })).filter(row => row.author);
    }
    const lock = Array.isArray(saved.wheels) ? saved.wheels : [];
    const fieldVisits=Object.fromEntries(Object.keys(activitySources).filter(kind=>saved.fieldVisits?.[kind]===true).map(kind=>[kind,true]));
    const imprint = attribution(saved.imprint);
    const shared = { v:VERSION, trophies, leaves, order, title, workshop, unlocked, challenge, fieldVisits,
      ...(imprint?.author.uid && {imprint}),
      wheels:[0, 1, 2].map(index => wheels.includes(lock[index]) ? lock[index] : null) };
    // Preserve proven experiences once, in the world that owns each surviving slot.
    for (const slot of slots) {
      if (allLegacyFish(slot, worldKey)) addEntry(shared, 'f01', { author:slot });
      if (slot.visionExperiences?.['white-stag-bell'] === true) addEntry(shared, 'f02', { author:slot });
    }
    const recordedTame = Object.values(legacyWorld?.farm?.stable?.animals || {}).find(animal =>
      animal?.species === 'courser' && animal.earned?.region === 5 && slots.some(slot=>slot.uid===animal.earned.owner));
    if(recordedTame)addEntry(shared,'f03',{author:slots.find(slot=>slot.uid===recordedTame.earned.owner)});
    return shared;
  }

  function addEntry(shared, source, receipt) {
    const entry = entryOf(source, receipt);
    if (!entry) return failure('invalid');
    const id = leafId(source);
    if (hasSource(shared, source)) return failure('already-recorded');
    if (!hasLeaf(shared, id)) shared.order.push(id);
    (shared.leaves[id] ||= []).push(entry);
    return { ok:true, leaf:id };
  }

  function regionalApproach(personal, region, visit = false) {
    const entry = regional(region);
    if (!entry) return null;
    const repeat = personal.approach[region] === true;
    if (visit) personal.approach[region] = true;
    return { title:entry.approach.title, text:repeat ? entry.approach.repeat : entry.approach.first,
      actions:['Enter', 'Leave'], reread:entry.approach.first };
  }

  function regionalReading(region, floor, { read = false, vaultOpened = false, seal = false } = {}) {
    const entry = regional(region)?.floors[floor];
    if (!entry || !Number.isInteger(floor) || (floor === 3 && !vaultOpened)) return null;
    return { title:entry.reading.title, text:read && entry.reread ? entry.reread : entry.reading.text,
      fullText:entry.reading.text, ...(seal && entry.afterSeal && { afterSeal:entry.afterSeal }) };
  }

  function vaultStatus(progress, region) {
    const info = regional(region);
    if (!info || !progress) return null;
    const dungeon = dungeonRules().get(region);
    const boss = dungeonRules().species[dungeon.deepBoss].name;
    const title = 'The vault chest';
    if (progress.claimed?.vault) return { state:'collected', title, text:'Collected today.' };
    const missing = dungeon.floors.slice(0, -1).filter(floor => progress.seals?.[floor.f] !== true)
      .map(floor => floor.name);
    if (missing.length) return { state:'seals', title, missing,
      text:'The chest is still locked. Seals needed from ' + missing.join(', ') + '.' };
    if (!progress.deepBoss) return { state:'boss', title, text:'Defeat ' + boss + ' to open the chest.' };
    return { state:'ready', title, action:'Open vault' };
  }

  function vaultReading(region, first) {
    const vault = regional(region)?.floors[3];
    return vault ? { title:vault.reading.title, text:first ? vault.reading.text : vault.repeat } : null;
  }

  function recordDeepDefeat(shared, { region, floor, deepBoss, author, day }) {
    if (!regional(region) || floor !== 3 || deepBoss !== true || !authorOf(author)?.uid || !localDate(day))
      return failure('invalid');
    if (shared.trophies[region]) return failure('already-earned');
    shared.trophies[region] = { author:authorOf(author), day, placement:null, legacy:false };
    return { ok:true, trophy:viewTrophy(shared, region) };
  }

  function viewTrophy(shared, region) {
    const earned = regional(region) && shared.trophies[region];
    if (!earned) return null;
    const info = regional(region);
    return { region, id:info.id, title:info.trophy.name, inscription:info.trophy.inscription,
      label:'Travel to ' + info.name, placement:earned.placement ? { ...earned.placement } : null,
      credit:earned.author?.name ?? null };
  }

  function trophyCollection(shared) {
    return content.regions.map(({region}) => viewTrophy(shared, region)).filter(Boolean);
  }

  function placeTrophy(shared, region, address, validate) {
    const trophy = regional(region) && shared.trophies[region];
    const placement = placementOf(address);
    if (!trophy || !placement) return failure('invalid');
    const key = placementKey(placement);
    if (Object.entries(shared.trophies).some(([id, other]) => Number(id) !== region &&
        other.placement && placementKey(other.placement) === key)) return failure('occupied');
    if (validate?.(placement) !== true) return failure('unavailable');
    trophy.placement = placement;
    return { ok:true };
  }

  function packTrophy(shared, region) {
    if (!regional(region) || !shared.trophies[region]?.placement) return failure('already-packed');
    shared.trophies[region].placement = null;
    return { ok:true };
  }

  function reconcileTrophies(shared, validPlacement) {
    for (const {region, placement} of trophyCollection(shared)) {
      if (placement && validPlacement(placement) !== true) packTrophy(shared, region);
    }
  }

  // Visible props come from the household record. Never put a second copy in inventory.
  const offsets = {top:[-.45,-.15,.15,.45],lower:[-.24,0,.24],upper:[-.24,0,.24]};
  function displays(home, floor, supports, occupied) {
    const slots=[];
    for (const parent of home.furnishings?.pieces || []) {
      const tr=parent.transform;
      if (tr?.floor!==floor || tr.kind!=='floor') continue;
      for (const surface of supports(parent)) {
        const positions=offsets[surface];
        if (!Array.isArray(positions)) continue;
        positions.forEach((x,i)=>{
          const surfaceId=parent.id+':'+surface+':'+i;
          const region=occupied?.get(surfaceId);
          slots.push({surfaceId,region,id:'trophy-'+(region || 'preview'),shape:'cup',
            transform:{floor,kind:'surface',parent:parent.id,surface,x,y:0,turn:0}});
        });
      }
    }
    return slots;
  }
  function displayed(shared,home,floor,supports) {
    const occupied=new Map();
    for (const [region,trophy] of Object.entries(shared?.trophies || {})) {
      const location=trophy.placement;
      if (location?.homeId===home.id && location.floor===floor) occupied.set(location.surfaceId,Number(region));
    }
    return occupied.size ? displays(home,floor,supports,occupied).filter(piece=>piece.region) : [];
  }
  function clearSupport(shared,homeId,parent) {
    reconcileTrophies(shared,p=>p.homeId!==homeId || (parent && !p.surfaceId.startsWith(parent+':')));
  }
  function travelTrophy(shared, region, context) {
    const trophy = viewTrophy(shared, region);
    if (!trophy?.placement || !context?.current?.()) return failure('The trophy is unavailable.');
    if (context.blocked?.()) return failure('Finish what you’re doing before travelling.');
    if (context.reachable?.(trophy.placement) !== true) return failure('Move closer to the trophy.');
    const arrival = context.entrance?.(trophy.id);
    if (!arrival || arrival.region !== region || arrival.id !== trophy.id ||
        !Array.isArray(arrival.position) || arrival.position.length !== 2 ||
        !arrival.position.every(Number.isFinite) || context.safe?.(arrival) !== true)
      return failure('The approach is blocked. Try again later.');
    if (!context.current()) return failure('The trophy is unavailable.');
    return { ok:true, arrival:{ region, id:arrival.id, position:[...arrival.position] } };
  }


  function awardTitle(shared, { author, awardId }) {
    const writer = authorOf(author);
    if (!writer?.uid || !awardKey(awardId)) return failure('invalid');
    if (shared.title) return failure('already-earned');
    shared.title = { author:writer, awardId };
    return { ok:true };
  }

  function recordSource(shared, receipt) {
    const source = receipt?.source;
    if (!authorOf(receipt?.author)?.uid || !field(source)) return failure('invalid');
    if (field(source).firsthand || ['f09', 'f12', 'f12-closed'].includes(source))
      return failure('settlement-required');
    if (['f04', 'f04-copy'].includes(source) && !anyForm(shared)) return failure('unavailable');
    if (['f05', 'f05-copy'].includes(source) && !anyForm(shared) && !hasLeaf(shared, 8))
      return failure('unavailable');
    if (source === 'f08-copy' && !hasLeaf(shared, 11)) return failure('unavailable');
    if (['f10', 'f10-copy'].includes(source) &&
        (!shared.title || (source === 'f10' && shared.title.author.uid !== receipt.author.uid)))
      return failure('unavailable');
    return addEntry(shared, source, receipt);
  }

  function recordActivity(shared, { kind, subject, settled, ...receipt }) {
    if (kind === 'smithing') {
      if (subject !== 'fine-gear' || settled !== true || !authorOf(receipt.author)?.uid) return failure('invalid');
      if (shared.imprint) return failure('already-recorded');
      shared.imprint = attribution(receipt);
      return {ok:true};
    }
    const entry = Object.hasOwn(activitySources, kind) && activitySources[kind];
    if(kind==='fishing' && subject==='bellwater-tench')subject='fish-bellwater-tench';
    if (!entry || entry[0] !== subject || settled !== true || !authorOf(receipt.author)?.uid)
      return failure('invalid');
    return addEntry(shared, entry[1], receipt);
  }

  function fieldVisit(shared, kind) {
    const data = Object.hasOwn(activitySources, kind) && activitySources[kind];
    if (!data || !hasSource(shared, data[1] + '-copy') || hasSource(shared, data[1])) return null;
    return { subject:data[0], arranged:shared.fieldVisits[kind]===true, action:'Arrange a field visit' };
  }

  function arrangeFieldVisit(shared, kind) {
    const visit=fieldVisit(shared,kind);
    if(!visit)return failure('unavailable');
    shared.fieldVisits[kind]=true;
    return { ok:true, subject:visit.subject };
  }

  function activeFieldVisit(shared, kind) {
    const visit=fieldVisit(shared,kind);
    return visit?.arranged ? visit.subject : null;
  }

  function compareTrophies(shared, receipt, homeId, validate) {
    const collection = trophyCollection(shared);
    if (!authorOf(receipt?.author)?.uid || !token(homeId)) return failure('invalid');
    if (collection.length !== content.regions.length || collection.some(trophy =>
      trophy.placement?.homeId !== homeId || validate?.(trophy.placement) !== true))
      return failure('I’ll need all eight in the same house to get a good impression. Once they’re up I can take the rubbing here.');
    return addEntry(shared, 'f09', receipt);
  }

  function renderEntry(entry) {
    const definition = field(entry.source);
    const account = content.accounts[definition.leaf - 1];
    const alternate = {
      'f05-copy': 'I found a tracing in the corner of a notice.',
      'f07-copy': 'I found a copy of the order behind a sketch of the forge.',
    };
    let words = account.variants[definition.variant];
    if (Object.hasOwn(alternate, entry.source)) words = words.replace(/^[^.]+\./, alternate[entry.source]);
    return {
      kind:definition.firsthand ? 'firsthand' : definition.lead ? 'lead' : definition.variant ? 'copy' : 'account',
      author:entry.author.name, actorId:entry.author.uid ?? null, source:definition.sourceLabel,
      place:entry.place ?? null, date:entry.date ? { ...entry.date } : null,
      text:words, ...(definition.drawing && { drawing:definition.drawing, figure:content.lineArt[entry.source] }),
    };
  }

  // Each proof has one permanent position. Never store paths, a progress counter
  // or a second claim flag in a slot. Copies and tips cannot stand in for a find.
  function pattern(shared) {
    const proofs = [
      ...content.regions.map(({region}) => {
        const trophy = shared.trophies[region];
        return trophy && {author:trophy.author, place:regional(region).name, day:trophy.day};
      }),
      ...[1,2,3].map(id => shared.leaves[id]?.find(row => row.source === firsthand(id))),
      shared.imprint
    ];
    const earned = proofs.flatMap((proof,i) => proof ? [{...proof, path:content.tracings[i]}] : []);
    if (!earned.length) return null;
    return {
      drawing:{path:earned.map(e=>e.path).join(' '), tracing:true,
        description:'Curved and straight strokes copied on one sheet, each in its original position.'},
      notes:earned.map(e=>[e.author?.name || 'A previous keeper',e.place,
        e.day || (e.date && e.date.season+' '+e.date.day+', year '+e.date.year)].filter(Boolean).join(' · '))
    };
  }

  function ledger(shared, personal, actorId) {
    const found = shared.order.map(id => ({
      id, title:content.accounts[id - 1].title, read:personal.read[id] === true,
      entries:shared.leaves[id].map(renderEntry),
    }));
    const drawings = found.filter(page => [1, 2, 3].includes(page.id)).flatMap(page =>
      page.entries.filter(entry => entry.drawing).map(entry => ({ ...entry, id:page.id })));
    const comparable = new Set(drawings.map(item => item.id)).size > 1;
    const titleUnread = shared.title && !hasLeaf(shared, 10);
    const last = personal.last && hasLeaf(shared, personal.last) ? personal.last : (found[0]?.id ?? null);
    const remarks = comparable ? ['There’s a gap in the ring on both pages. It’s on the same side.'] : [];
    if (comparable && actorId && drawings.some(drawing => drawing.actorId === actorId))
      remarks.push('I thought I’d smudged mine.');
    if (comparable && hasSource(shared, 'f01') && hasSource(shared, 'f03'))
      remarks.push('The little stroke points down to the wave on one and the hoof on the other. I’d like to see the thing these were copied from.');
    if (comparable && hasSource(shared, 'f02'))
      remarks.push('There’s one mark above the bell where I thought there were just cracks. Somebody drew it that way on purpose.');
    const workshop = shared.workshop;
    const sheet = pattern(shared);
    return {
      title:'Field Ledger', tab:'Unusual Findings', last, found, pattern:sheet,
      front:found.length || sheet ? null : 'If you saw something worth another look, write down what you saw and where you were standing. Sign your own name. Leave the next person room to disagree.',
      frontBy:found.length || sheet ? null : 'The first owner of this book',
      comparison:comparable ? { drawings, remarks } : null,
      titleNotice:titleUnread ? 'Open the steward’s note' : null,
      route:personal.read[7] && personal.read[8]
        ? 'The smith punched the same curve through both sheets. I held them up to the light and it made a single line.' : null,
      pin:hasLeaf(shared, 11) ? { siteId:'p5-shrine' } : null,
      receipt:workshop ? { title:'Workshop receipt',
        signature:workshop.signature === 'blank' ? null : workshop.author.name,
        date:workshop.date ? { ...workshop.date } : null } : null,
    };
  }

  function readLeaf(shared, personal, id) {
    if (!Number.isInteger(id) || !hasLeaf(shared, id)) return failure('unavailable');
    personal.read[id] = true;
    personal.last = id;
    return { ok:true };
  }

  function workshopOffer(shared, smithing) {
    const tag = hasLeaf(shared, 7);
    const repair = hasLeaf(shared, 8);
    if (!tag && !repair) return null;
    if (!tag) return { state:'tag', text:'Look on the Pattern Racks in the Foundry for the tag. If you’d rather stay up here in daylight, Gus has a copy on his noticeboard in Four Fords.' };
    if (!repair) return { state:'repair', text:'Bring me the maintenance page too. There’s one under the bench you’ve got written there. Or try the Return Desk in the Stacks.' };
    if (shared.workshop) return { state:shared.workshop.fitted ? 'fitted' : 'ready',
      text:'Try that below the wheels before you try turning them. Don’t put the hammer to it. I can make the fit again while I’ve still got the mould.' };
    const replies = [
      ['f01', 'Ask a fisher after the Bellwater Tench. I’ve heard of people seeing a pattern in its fin when they brought it up.'],
      ['f02', 'Nell can show you what’s left of the carving. Ask her where people have seen the whole beam, with the bell still in its place.'],
      ['f03', 'There are Cinder coursers on the dry terraces who still stand on the old clay.'],
      ['f09', 'Put all eight where you can turn them over in one place and make one rubbing from the backs.'],
      ['f10', shared.title ? 'Open the steward’s note' : 'The steward gives a fresh impression to the champion. Bring a copy if the house has one.'],
    ].filter(([source]) => !hasLeaf(shared, leafId(source)) ||
      ([1, 2, 3].includes(leafId(source)) && !hasSource(shared, source)))
      .map(([source, text]) => ({ source, text }));
    if (replies.length) return { state:'observations', replies };
    return smithing >= 60
      ? { state:'casting', mode:'independent', action:'Cast the stay' }
      : { state:'casting', mode:'assisted', action:'Set the casting pattern' };
  }

  function finishWorkshop(shared, { author, place, calendar, smithing, mode, signature, settled }) {
    const entry = entryOf('f07', { author, place, calendar });
    const offer = workshopOffer(shared, smithing);
    if (!entry?.author.uid || !Number.isFinite(smithing) || smithing < 0 ||
        offer?.state !== 'casting' || offer.mode !== mode || settled !== true ||
        !['name', 'blank'].includes(signature)) return failure('unavailable');
    delete entry.source;
    shared.workshop = { ...entry, mode, signature, fitted:false };
    return { ok:true };
  }

  function lockOffer(shared) {
    if (!hasLeaf(shared, 11)) return null;
    if (shared.unlocked) return { state:'open', action:'Enter the lower works', leave:'Leave' };
    return {
      state:shared.workshop?.fitted ? 'set' : 'unfitted',
      plates:['INLET', 'STILE', 'SHELTER'].map((name, index) =>
        ({ name, index, selection:shared.wheels[index], choices:[...wheels] })),
      action:shared.workshop?.fitted ? 'Try the door' : shared.workshop ? 'Fit the stay' : 'Inspect the empty slot',
      leave:'Leave',
    };
  }

  function setWheel(shared, index, symbol) {
    if (!hasLeaf(shared, 11) || shared.unlocked || ![0, 1, 2].includes(index) ||
        (!wheels.includes(symbol) && symbol !== null)) return failure('unavailable');
    shared.wheels[index] = symbol;
    return { ok:true };
  }

  function fitStay(shared) {
    if (!hasLeaf(shared, 11) || !shared.workshop || shared.workshop.fitted) return failure('unavailable');
    shared.workshop.fitted = true;
    return { ok:true };
  }

  function tryDoor(shared) {
    if (!shared.workshop?.fitted || !hasLeaf(shared, 11)) return failure('unfitted');
    if (!shared.wheels.every(value => wheels.includes(value))) return failure('unset');
    if (!['Wave', 'Hoof', 'Bell'].every((value, index) => shared.wheels[index] === value))
      return failure('The wheels caught and stopped.');
    if (shared.unlocked) return failure('already-open');
    shared.unlocked = true;
    return { ok:true };
  }

  function depthVisibility(shared) {
    return { pin:hasLeaf(shared, 11), enter:shared.unlocked, named:shared.challenge.entered,
      warning:shared.unlocked ? 'VERY HARD' : null };
  }

  function enterDepths(shared, personal) {
    if (!shared.unlocked || personal.visit || !Number.isSafeInteger(personal.sequence + 1))
      return failure('unavailable');
    shared.challenge.entered = true;
    personal.sequence++;
    personal.visit = { number:personal.sequence, floor:0, recovered:false };
    personal.arrived[0] = true;
    return { ok:true, visit:personal.sequence };
  }

  function leaveDepths(personal, visit) {
    if (!activeVisit(personal, visit)) return failure('stale');
    personal.visit = null;
    return { ok:true };
  }

  const activeVisit = (personal, visit, floor) => Number.isSafeInteger(visit) && personal?.visit?.number === visit &&
    (floor === undefined || personal.visit.floor === floor);

  function depthFloor(shared, personal, visit, next, shortcut = false) {
    if (!activeVisit(personal, visit) || ![0, 1, 2].includes(next) ||
        (shortcut ? !personal.arrived[next] : Math.abs(personal.visit.floor - next) !== 1) ||
        (next > 0 && !shared.challenge.bypass)) return failure('unavailable');
    personal.visit.floor = next;
    personal.arrived[next] = true;
    return { ok:true };
  }

  function liftGrate(shared, personal, visit) {
    if (!activeVisit(personal, visit, 0) || shared.challenge.bypass) return failure('unavailable');
    shared.challenge.bypass = true;
    return { ok:true };
  }

  function repairDepths(shared, personal, { visit, profession, eligible, settled, ...receipt }) {
    if (!activeVisit(personal, visit, 1) || shared.challenge.repair ||
        !['Blacksmithing', 'Carpentry', 'Inscription'].includes(profession) ||
        eligible !== true || settled !== true || receipt.author?.uid !== personal.owner)
      return failure('unavailable');
    const entry = entryOf('f07', receipt);
    if (!entry) return failure('invalid');
    shared.challenge.repair = entry;
    return { ok:true };
  }

  function saveExerciseDraft(personal, visit, value) {
    if (!activeVisit(personal, visit, 1) || typeof value !== 'string') return failure('unavailable');
    personal.exerciseDraft = value.slice(0, 4000);
    return { ok:true };
  }

  // Use the existing sandboxed SQL exercise evaluator and its exact output comparison.
  function finishDepthExercise(shared, personal, visit, result) {
    if (!activeVisit(personal, visit, 1) || result?.ok !== true) return failure('unavailable');
    shared.challenge.bench = true;
    return { ok:true };
  }

  function recoverDepths(shared, personal, visit, { safe } = {}) {
    const floor = personal.visit?.floor;
    if (!activeVisit(personal, visit) || ![1, 2].includes(floor) || !shared.challenge.bench ||
        personal.visit.recovered || safe !== true) return failure('unavailable');
    personal.visit.recovered = true;
    return { ok:true };
  }

  function recordDepthDefeat(shared, personal, { visit, settled, rematch, day, ...receipt }) {
    if (!activeVisit(personal, visit, 2) || receipt.author?.uid !== personal.owner || settled !== true)
      return failure('unavailable');
    const entry = entryOf('f12', receipt);
    if (!entry) return failure('invalid');
    if (!shared.challenge.victory) {
      shared.challenge.victory = entry;
      return { ok:true, first:true, claim:'household' };
    }
    if (rematch !== true || !localDate(day) || personal.rematchDay === day) return failure('already-earned');
    personal.rematchDay = day;
    return { ok:true, first:false, claim:'daily' };
  }

  function setSpill(shared, { setting, ...receipt }) {
    if (!shared.challenge.victory || !authorOf(receipt.author)?.uid) return failure('unavailable');
    if (setting === 'later') return { ok:true, deferred:true };
    if (!['open', 'closed'].includes(setting)) return failure('invalid');
    if (shared.challenge.spill === setting) return failure('already-set');
    const entry = entryOf(setting === 'open' ? 'f12' : 'f12-closed', receipt);
    if (shared.challenge.spill) shared.challenge.revisions.push({ ...entry, setting });
    else addEntry(shared, entry.source, receipt);
    if (shared.challenge.revisions.length > 64) shared.challenge.revisions.shift();
    shared.challenge.spill = setting;
    return { ok:true };
  }

  const prizes = Object.freeze([
    Object.freeze({ id:'p-exp-offhand', name:'Vale’s Counterweight', slot:'shield', circle:8, art:'shield',
      inscription:'The strap fits either hand. The weight has been cut down twice where the keeper found it hard to hold.' }),
    Object.freeze({ id:'p-exp-furnishing', name:'The Porter’s Cup', kind:'furnishing',
      inscription:'Vale’s sister scratched a short mark below the lip. That was as much as you could carry up the steps without wetting your sleeve.' }),
  ]);

  function claimDepthPrizes(shared, deliver) {
    if (!shared.challenge.victory || shared.challenge.prizeClaimed || deliver?.(prizes) !== true)
      return failure('unavailable');
    shared.challenge.prizeClaimed = true;
    return { ok:true };
  }

  const RELIC_HINTS = Object.freeze({
    u_w1:'The first successful interrupt restores some stamina.',
    u_w2:'The first slow lasts longer.',
    u_w3:'The first successful parry strengthens your next counterattack.',
    u_w4:'Find nearby forage within sight while exploring on foot.',
    u_w5:'Recover one base material on the first eligible smithing job each day.',
    u_w6:'The first independent damaging spell refunds some mana.',
    u_w7:'Your first defensive Technique cushions your next magical hit.',
    u_w8:'Mark the nearest surveyed exit on this floor’s map.',
    'p-exp-offhand':'The first qualifying independent Circle VIII Technique grants brief protection.',
  });
  const relicBenefit = id => Object.hasOwn(RELIC_HINTS, id) ? RELIC_HINTS[id] : null;

  function relicWork(personal, { equipped, day, success, baseMaterials, eligible }) {
    if (equipped !== 'u_w5' || !localDate(day) || personal.smithDay === day ||
        success !== true || eligible !== true || !Number.isSafeInteger(baseMaterials) || baseMaterials < 2)
      return null;
    personal.smithDay = day;
    return { refund:1 };
  }

  const combatKinds = Object.freeze({
    u_w1:'interrupt', u_w2:'slow', u_w3:'parry', u_w6:'spell', u_w7:'defense', 'p-exp-offhand':'technique',
  });

  function encounterEffect(personal, { equipped, encounter, kind, success, independence, circle, cost, power }) {
    if (!Object.hasOwn(combatKinds, equipped) || combatKinds[equipped] !== kind ||
        !token(encounter) || success !== true) return null;
    const used = personal.effects.find(entry => entry.encounter === encounter);
    if (used?.ids.includes(equipped)) return null;
    if (kind === 'spell' && (independence !== true || !Number.isFinite(power) || power <= 0 ||
        !Number.isSafeInteger(cost) || cost < 2)) return null;
    if (equipped === 'p-exp-offhand' && (independence !== true || circle !== 8)) return null;
    if (used) used.ids.push(equipped);
    else personal.effects.push({ encounter, ids:[equipped] });
    if (personal.effects.length > 32) personal.effects.shift();
    switch (kind) {
      case 'interrupt': return { stamina:5 };
      case 'slow': return { durationMs:750 };
      case 'parry': return { counterMultiplier:1.15 };
      case 'spell': return { mana:Math.max(1, Math.floor(cost / 4)) };
      case 'defense': return { magicDamageMultiplier:.85 };
      case 'technique': return { protection:true };
      default: return null;
    }
  }

  function explorationEffect({ equipped, onFoot, exploring, visibleForage, surveyedExits, point }) {
    if (equipped === 'u_w4' && onFoot && exploring) {
      return { forage:(visibleForage || []).filter(item => item.visible === true && item.distance <= 5).map(item => item.id) };
    }
    if (equipped !== 'u_w8' || !point) return null;
    const closest = (surveyedExits || []).filter(exit => exit.surveyed === true &&
      exit.point?.length === 2 && exit.point.every(Number.isFinite)).reduce((best, exit) => {
      const distance = item => Math.hypot(point[0] - item.point[0], point[1] - item.point[1]);
      return !best || distance(exit) < distance(best) ? exit : best;
    }, null);
    return closest ? { exit:closest.id } : null;
  }

  return {
    normalize, normalizeWorld, regional, regionalApproach, regionalReading, vaultStatus, vaultReading, recordDeepDefeat,
    viewTrophy, trophyCollection, placeTrophy, packTrophy, reconcileTrophies, displays, displayed, clearSupport, travelTrophy, compareTrophies,
    awardTitle, recordSource, recordActivity, pattern, fieldVisit, arrangeFieldVisit, activeFieldVisit, ledger, readLeaf, workshopOffer, finishWorkshop,
    lockOffer, setWheel, fitStay, tryDoor, depthVisibility, enterDepths, leaveDepths, depthFloor, liftGrate,
    repairDepths, saveExerciseDraft, finishDepthExercise, recoverDepths, recordDepthDefeat, setSpill, claimDepthPrizes,
    relicBenefit, relicWork, encounterEffect, explorationEffect,
  };
})();
if (typeof module !== 'undefined') module.exports = PilgrimageExpeditions;
