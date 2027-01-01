const FieldJournal = (() => {
  const farm = typeof Farm !== 'undefined' ? Farm : require('./farm');
  const content = typeof Content !== 'undefined' ? Content : require('./quests');
  const books = Object.freeze({creatures:'Field Guide to Creatures', plants:'Herbalist’s Atlas', fishing:'Fishing Waters'});
  const price = 100;
  const dockCat = 'a11';
  const nativeFishIds=[
    'harbor-sprat','dock-perch','sea-bass','brass-scaled-wrasse',
    'mud-minnow','reed-perch','marsh-pike','ghost-eel','stream-dace','golden-rudd','fell-trout','sun-carp',
    'river-roach','ferry-bream','great-pike','old-whiskers','ash-loach','cinder-perch','furnace-trout','ember-koi',
    'blind-cavefish','pale-loach','lantern-eel','glimmerfin','ice-smelt','snow-char','frost-salmon','glacier-ghostfish',
    'ink-minnow','paper-carp','scholars-sturgeon','the-footnote'
  ];
  const shoreGrounds=[null,'p','b','v','f','k','q','w','a'];
  const fish = Object.fromEntries(content.FISH.flatMap((row,index) => row.map((name,tier) => [
    'fish.'+nativeFishIds[index*4+tier],
    {name, native:true, regions:[index+1], grounds:[shoreGrounds[index+1]], rarity:tier===3?2:tier===2?1:0, gate:tier===3?45:tier===2?20:0,
      habitat:tier>=2?'Cast beyond the bank.':'Try a cast near the bank.'}
  ])));
  const catalogs = {creatures:farm.animals, plants:Object.fromEntries(Object.entries(farm.crops).map(([id,crop])=>['plant.'+id,crop])), fishing:fish};
  const editions=new Map();
  let wilderness;
  // Guide registration must not enroll a wild species in the household spawn tables.
  function installWilderness(catalog) {
    editions.clear();
    wilderness=catalog;
    const creatures={...farm.animals};
    for(const row of Object.values(catalog.species)){
      if(!row.ready||!key(row.id)||(!row.surface&&!row.site&&!Object.hasOwn(farm.animals,row.id)))continue;
      const rarity=row.tier>=5?3:row.tier>=3?2:row.tier>=2?1:0;
      creatures[row.id]={...row,region:row.regions[0],rarity,...farm.animals[row.id]};
    }
    catalogs.creatures=creatures;
  }
  function speciesId(book,id) {
    if(typeof id!=='string')return id;
    if(book==='creatures'&&wilderness)return wilderness.canonical(id)??id;
    if(book==='plants'&&Object.hasOwn(farm.crops,id))return 'plant.'+id;
    return /^(fish|fungus|plant)-/.test(id)?id.replace('-','.'):id;
  }
  const fishName = name => typeof name==='string' ? name.trim().toLowerCase().replaceAll('’',"'") : '';
  const aliases = new Map(Object.entries(fish).map(([id,entry])=>[fishName(entry.name),id]));
  const fishId = name => aliases.get(fishName(name));
  const key = value => typeof value==='string' && /^[a-z0-9][a-z0-9:_.-]{0,79}$/i.test(value) &&
    !Object.hasOwn(Object.prototype,value);
  function species(book,id) {
    id=speciesId(book,id);
    const entries = catalogs[book];
    return Object.hasOwn(books,book) && Object.hasOwn(entries,id) ? entries[id] : null;
  }
  function register(book, entries) {
    if(!['plants','fishing'].includes(book))return;
    editions.clear();
    for(const [id,entry] of Object.entries(entries)){
      const canonical=speciesId(book,id);
      if(!key(canonical))continue;
      catalogs[book][canonical]={...catalogs[book][canonical],...entry};
      if(book==='fishing'&&fishName(entry.name))aliases.set(fishName(entry.name),canonical);
    }
  }
  function installEcology(ecology) {
    for(const row of ecology.entries){
      const book=row.category==='fish'?'fishing':'plants', id=speciesId(book,row.id);
      // Existing crops retain their farm rules, and native fish retain their SQL gates.
      const original=species(book,id);
      const rarity=original?.rarity??row.band;
      const gate=original?.gate??(book==='fishing'?[0,20,45,45][row.band]:row.gate);
      const habitat=book==='plants'&&original?original.habitat:row.habitat;
      register(book,{[id]:{...row,...original,habitat,grounds:row.grounds,regions:row.regions,rarity,gate}});
    }
  }
  function installFishing(catalog) {
    for(const row of catalog.species){
      const original=species('fishing',row.id);
      const habitat=row.grounds.map(id=>id.replaceAll('-',' ')).join(' / ');
      register('fishing',{[row.id]:{
        ...row,...original,habitat,grounds:original?.grounds||[],
        regions:row.regions||original?.regions||[],waterHabitats:row.grounds,sqlCircle:row.sqlCircle,
        rarity:original?.rarity??row.band,gate:row.gate,legacyHabitat:original?.habitat,
      }});
    }
  }
  const entries = book => Object.hasOwn(books,book)?Object.entries(catalogs[book]):[];
  // A guide is bound into each profession kit. The kit checks custody, including
  // the character and world. Legacy farm.books remain untouched in old saves.
  const guideKits = {creatures:'taming',plants:'field',fishing:'fishing'};
  function owned(farmState,book,id,actor,worldId=actor?.professionInventory?.worldId) {
    if (!Object.hasOwn(books,book))return false;
    const inventory=actor?.professionInventory, kit=inventory?.kits?.[guideKits[book]];
    return !!farmState?.books?.[book] || book==='creatures'&&id===dockCat ||
      !!(inventory?.v===1 && inventory.owner===actor.uid && inventory.worldId===worldId && kit?.tier>0 && !kit.banked);
  }
  const object = value => !!value && typeof value==='object' && !Array.isArray(value);
  const whole = value => Number.isSafeInteger(value) && value>=0;
  const positive = value => whole(value) && value>0;
  const maxVisibleGroup=64;
  const memberKey=value=>whole(value)||key(value)&&value.length<=40;
  function wildSource(id,groupId) {
    const row=typeof id==='string'&&wilderness?.get(id);
    if(!row?.ready||!(row.surface||row.site)||!key(groupId))return null;
    const source='wild:'+row.id+':'+groupId;
    return key(source)?source:null;
  }
  function wildEvent(book,id,e) {
    const prefix='wild:'+id+':';
    return book==='creatures'&&['seen','tame'].includes(e.kind)&&e.source.startsWith(prefix)&&
      wildSource(id,e.source.slice(prefix.length))===e.source&&
      (e.kind!=='tame'||e.memberId===undefined||memberKey(e.memberId));
  }
  const normalized = new WeakSet();
  const originalGrid = '768x1152';
  const activeGrid = () => typeof Geography==='undefined' ? originalGrid : Geography.size.join('x');
  const siteValid = site => object(site)&&key(site.space)&&Number.isInteger(site.region)&&
    site.region>=1&&site.region<=8&&[site.x,site.y].every(n=>Number.isFinite(n)&&n>=0&&n<8192);
  function seenSource(source) {
    if(typeof source!=='string'||!source.startsWith('farm:'))return false;
    const slot=source.slice(5);
    return /^verge:[1-8]:[0-9]{1,4}:[0-9]{1,4}$/.test(slot)||slot==='dock-cat'||slot==='1:reid-oats'||Object.prototype.propertyIsEnumerable.call(farm.animals,slot)||
      /^ecology:[phclbivfkrqwdao]:legend:(fungus|plant)-[a-z-]+$/.test(slot)||
      /^[1-8]:[0-5]$/.test(slot)||/^ecology:[phclbivfkrqwdao]:(fungus|plant):[01]$/.test(slot);
  }
  function olderCatches(slot) {
    const historical = {};
    for(const [name,total] of Object.entries(slot.fishlog||{})){
      const id=fishId(name);
      if(id&&Number.isSafeInteger(total)&&total>0)historical[id]=Math.min(Number.MAX_SAFE_INTEGER,(historical[id]||0)+total);
    }
    return historical;
  }
  // Keep the old aggregate cells for legacy saves. Only dated, firsthand events
  // carry a pin. Reports never enter these counters or the landing sequence.
  const cleanText = value => typeof value==='string'?value.trim().slice(0,160):'';
  function encounter(e) {
    if(!e||!siteValid(e.site)||!['landed','seen','harvest','tame'].includes(e.kind)||
        !key(e.source)||!whole(e.generation))return null;
    const {space,region,x,y}=e.site;
    const row={kind:e.kind,source:e.source,generation:e.generation,site:{space,region,x,y}};
    if(e.source.startsWith('wild:')){
      if(e.kind==='tame'&&memberKey(e.memberId))row.memberId=e.memberId;
      if(e.kind==='seen'){
        row.groupSize=positive(e.groupSize)&&e.groupSize<=maxVisibleGroup?e.groupSize:1;
        for(const k of ['activity','habitat']){
          const value=cleanText(e[k]);
          if(value)row[k]=value;
        }
      }
    }
    for(const k of ['date','castId','pole','lure','bait','access','bodyId','food','outcome']){
      const value=cleanText(e[k]);
      if(value)row[k]=value;
    }
    for(const k of ['massMg','quantity'])if(positive(e[k]))row[k]=e[k];
    if(e.personalBest===true)row.personalBest=true;
    return row;
  }
  function note(e) {
    if(!e||!key(e.source)||!positive(e.region)||e.region>8)return null;
    return {source:e.source,region:e.region,speaker:cleanText(e.speaker),clue:cleanText(e.clue),date:cleanText(e.date)};
  }
  const studyGoals={observed:2,studied:3,expert:5,scarce:3};
  function creatureStudy(id,total,events,cells) {
    const seenRegions=new Set(cells.filter(c=>c.space==='world').map(c=>c.region));
    const activities=new Set();
    let largestGroup=total?1:0;
    for(const e of events){
      if(e.site.space==='world')seenRegions.add(e.site.region);
      if(e.kind!=='seen')continue;
      if(e.activity)activities.add(e.activity);
      largestGroup=Math.max(largestGroup,e.groupSize||1);
    }
    const studied=total>=studyGoals.studied;
    const scarce=wilderness?.get(id)?.tier>=studyGoals.scarce;
    const expertAt=activities.size<2?studyGoals.expert:scarce?studyGoals.studied:studyGoals.expert-1;
    const rank=total>=expertAt?'Expert knowledge':studied?'Well studied':
      total>=studyGoals.observed?'Observed':null;
    return {seenRegions:[...seenRegions],firstSeen:events[0]??null,largestGroup,studied,...(rank?{rank}:{})};
  }
  function knowledge(slot,book,id) {
    id=speciesId(book,id);
    const info=page(slot,book,id);
    const saved=slot.fieldJournal?.pages?.[book+':'+id];
    const events=saved?.events||[],notes=saved?.notes||[];
    const regions=new Set([...notes.map(n=>n.region),...info.cells.filter(c=>c.space==='world').map(c=>c.region)]);
    const firsthand=info.total-info.historical;
    const rank=firsthand>=3?'Well studied':info.total?'Discovered':info.reports.length?'Reported':'Undiscovered';
    return {...info,rank,events,notes,regions:[...regions],confidence:Math.min(3,firsthand+info.reports.length),
      ...(book==='creatures'?creatureStudy(id,firsthand,events,info.cells):{}),
      gathered:events.reduce((n,e)=>n+(e.kind==='harvest'?e.quantity||0:0),0),
      tamed:events.filter(e=>e.kind==='tame').length};
  }
  function sealed(slot,book,id) {
    const entry=species(book,id);
    if(!entry||id===dockCat)return false;
    const rare=entry.legend||entry.legendary||entry.denominator||(entry.band??entry.rarity)>=2;
    return !!rare&&page(slot,book,id).status==='unrecorded';
  }
  function baseline(slot) {
    const raw=slot.fieldJournal;
    if(object(raw)&&normalized.has(raw))return raw;
    const historical=olderCatches(slot);
    const grid=activeGrid();
    const journal={v:1,historical,pages:{},sources:{},leaves:{},...(grid===originalGrid?{}:{grid})};
    const oldSurface=raw?.grid!==grid&&grid!==originalGrid;
    if(raw?.v===1){
      journal.historical=object(raw.historical)?Object.fromEntries(Object.entries(raw.historical)
        .filter(([id,n])=>species('fishing',id)&&positive(n))):{};
      for(const [code,entry] of Object.entries(object(raw.pages)?raw.pages:{})){
        const [book,id]=code.split(':');
        if(!species(book,id)||!object(entry))continue;
        const cells={}, cellCounts={world:0,'earlier-map':0,other:0};
        for(const c of Object.values(object(entry.cells)?entry.cells:{})){
          if(!siteValid(c)||!positive(c.count)||!Number.isInteger(c.x)||!Number.isInteger(c.y)||
            c.x%24||c.y%24)continue;
          // Old bins have no exact point or water body to project onto the expanded surface.
          const space=oldSurface&&c.space==='world'?'earlier-map':c.space;
          const category=space==='world'||space==='earlier-map'?space:'other';
          if(cellCounts[category]>=192)continue;
          const cellKey=[space,c.region,c.x,c.y].join(':');
          if(!cells[cellKey])cellCounts[category]++;
          cells[cellKey]={space,region:c.region,x:c.x,y:c.y,count:c.count};
        }
        const reports=Array.isArray(entry.reports)?[...new Set(entry.reports.filter(key))].slice(0,24):[];
        journal.pages[book+':'+speciesId(book,id)]={reports,cells,total:whole(entry.total)?entry.total:0,
          notes:(Array.isArray(entry.notes)?entry.notes:[]).map(note).filter(n=>n&&reports.includes(n.source)).slice(0,24),
          events:(Array.isArray(entry.events)?entry.events:[]).map(encounter)
            .filter(e=>e&&(!e.source.startsWith('wild:')||wildEvent(book,speciesId(book,id),e))).map(e=>{
            if(oldSurface&&e.site.space==='world')e.site.space='earlier-map';
            return e;
          })};
      }
      // Older lists did not resolve all the landed name aliases. Recover their
      // totals independently of the journal's verified location cells.
      for(const [id,total] of Object.entries(historical)){
        const unmarked=Math.max(0,total-(journal.pages['fishing:'+id]?.total||0));
        if(unmarked>(journal.historical[id]||0))journal.historical[id]=unmarked;
      }
      for(const [id,read] of Object.entries(object(raw.leaves)?raw.leaves:{})){
        if(leaf(id)&&(read===0||read===1||read===2))journal.leaves[id]=read;
      }
      for(const [source,generation] of Object.entries(object(raw.sources)?raw.sources:{})){
        if(!whole(generation))continue;
        if(source==='landed'||source.startsWith('landed:'))
          journal.sources.landed=Math.max(journal.sources.landed??-1,generation);
        else if(source.startsWith('seen:')&&seenSource(source.slice(5))||/^(harvest|tame):/.test(source)&&key(source.split(':').slice(1).join(':')))journal.sources[source]=generation;
      }
    }
    normalized.add(journal);
    return slot.fieldJournal=journal;
  }
  function page(slot,book,id) {
    id=speciesId(book,id);
    const saved=slot.fieldJournal?.v===1?baseline(slot):null;
    const p=saved?.pages[book+':'+id];
    const historical=book==='fishing'?((saved?.historical||olderCatches(slot))[id]||0):0;
    const total=(p?.total||0)+historical;
    return {status:total?'confirmed':p?.reports?.length?'reported':'unrecorded',
      total,historical,reports:p?.reports?.slice()||[],cells:Object.values(p?.cells||{})};
  }
  // Each moving group keeps the same source while its members split and rejoin.
  // Reconstruct the latest life from dated evidence so new species don't need a
  // second, ever-growing set of saved cursors alongside the map markers.
  const groupIndexes = new WeakMap();
  function indexGroup(groups,e) {
    let group=groups.get(e.source);
    if(group&&group.generation>e.generation)return;
    if(!group||group.generation<e.generation){
      group={generation:e.generation,tamed:new Set()};
      groups.set(e.source,group);
    }
    if(e.kind==='seen')group.sighting=e;
    if(e.kind==='tame')group.tamed.add(String(e.memberId??''));
  }
  function groupsOn(entry) {
    if(!groupIndexes.has(entry)){
      const groups=new Map();
      for(const e of entry.events||[])if(e.source.startsWith('wild:'))indexGroup(groups,e);
      groupIndexes.set(entry,groups);
    }
    return groupIndexes.get(entry);
  }
  function record(slot,event) {
    const {kind,book,source,generation,site}=event;
    const id=speciesId(book,event.id);
    const unchanged={changed:false,firstConfirmation:false};
    if(!species(book,id)||!key(source)||!['report',...(book==='fishing'?['landed']:['seen',book==='plants'?'harvest':'tame'])].includes(kind))return unchanged;
    const report=kind==='report';
    if(kind==='harvest'&&!positive(event.quantity)||kind==='tame'&&event.success!==true)return unchanged;
    const wild=source.startsWith('wild:');
    if(wild&&!wildEvent(book,id,event))return unchanged;
    if(!report&&(!whole(generation)||!siteValid(site)||kind==='seen'&&!wild&&!seenSource(source)))return unchanged;
    const code=book+':'+id;
    const journal=baseline(slot);
    // Fishing supplies one persisted sequence per character across all grounds.
    const cursor=kind==='landed'?'landed':kind+':'+source;
    const previous=journal.pages[code];
    if(report&&(previous?.reports?.includes(source)||previous?.reports?.length>=24))return unchanged;
    const group=wild&&previous?groupsOn(previous).get(source):null;
    if(group&&generation<group.generation)return unchanged;
    const sameLife=group?.generation===generation&&wild;
    if(sameLife){
      if(kind==='seen'){
        const old=group.sighting;
        if(!old||!positive(event.groupSize)||event.groupSize>maxVisibleGroup||
           event.groupSize<=old.groupSize)return unchanged;
        old.groupSize=event.groupSize;
        return {changed:true,firstConfirmation:false};
      }
      if(group.tamed.has(String(event.memberId??'')))return unchanged;
    }
    if(!report&&!wild&&generation<=(journal.sources[cursor]??-1))return unchanged;
    const firstConfirmation=!report&&!page(slot,book,id).total;
    const target=journal.pages[code] ||= {reports:[],cells:{},total:0};
    revisions.set(journal,(revisions.get(journal)||0)+1);
    if(report){
      target.reports.push(source);
      const n=note(event);
      if(n)(target.notes??=[]).push(n);
    }else{
      const eventRow=encounter(event);
      if(!eventRow.date)eventRow.date=new Date().toISOString().slice(0,10);
      if(wild)indexGroup(groupsOn(target),eventRow);
      else journal.sources[cursor]=generation;
      (target.events??=[]).push(eventRow);
      // A harvest or tame following the same sighting adds details, not another sighting.
      if(sameLife||(kind==='harvest'||kind==='tame')&&journal.sources['seen:'+source]===generation)
        return {changed:true,firstConfirmation};
      target.total++;
      const x=Math.floor(site.x/24)*24,y=Math.floor(site.y/24)*24;
      const cellKey=[site.space,site.region,x,y].join(':');
      if(!target.cells[cellKey]&&Object.values(target.cells).filter(cell=>cell.space===site.space).length<192)
        target.cells[cellKey]={space:site.space,region:site.region,x,y,count:0};
      if(target.cells[cellKey])target.cells[cellKey].count++;
    }
    return {changed:true,firstConfirmation};
  }
  const rarePages=[
    'creatures:a09','plants:plant.duskflower','fishing:fish.sun-carp','fishing:fish.old-whiskers',
    'creatures:a25','plants:plant.silverthorn','creatures:glasshorn','fishing:fish.the-footnote'
  ];
  function leaf(code) {
    if(typeof code!=='string'||code.split(':').length!==2)return null;
    const index=rarePages.indexOf(code);
    const [book,id]=code.split(':');
    const entry=species(book,id);
    const region=index>=0?index+1:entry?.regions?.[0]||entry?.region;
    return entry&&positive(region)&&region<=8&&(index>=0||entry.legendary||entry.denominator||(entry.band??entry.rarity)>=1)
      ?{code,region,book,id,entry}:null;
  }
  function leaves(slot) {
    const saved=slot.fieldJournal?.v===1?baseline(slot).leaves:{};
    return Object.entries(saved).filter(([,read])=>read!==2).map(([code,read])=>({...leaf(code),read:read===1}));
  }
  function dropLeaf(slot,region,roll) {
    if(!positive(region)||region>8||!(roll>=0&&roll<.03))return null;
    const pool=Object.keys(books).flatMap(book=>entries(book).map(([id])=>book+':'+id))
      .filter(code=>leaf(code)?.region===region&&code!==rarePages[region-1]);
    const code=pool.length&&roll>0&&roll<.02?pool[Math.floor(roll*pool.length/.02)]:rarePages[region-1];
    return leaf(code)&&!Object.hasOwn(slot.fieldJournal?.leaves||{},code)?code:null;
  }
  function collectLeaf(slot,code) {
    if(!leaf(code))return false;
    const saved=baseline(slot).leaves;
    if(Object.hasOwn(saved,code))return false;
    saved[code]=0;
    return true;
  }
  function readLeaf(slot,code) {
    const row=leaf(code);
    if(!row||slot.fieldJournal?.v!==1)return null;
    const saved=baseline(slot).leaves;
    if(saved[code]!==0&&saved[code]!==1)return null;
    if(!saved[code]){
      record(slot,{kind:'report',book:row.book,id:row.id,source:'field-page:'+row.region,region:row.region,speaker:'Bound page',clue:row.entry.habitat});
      saved[code]=1;
    }
    return row;
  }
  function canOpen(farmState,slot,book,id) {
    return !!species(book,id) && (owned(farmState,book,id,slot) || slot.fieldJournal?.leaves?.[book+':'+speciesId(book,id)]===1);
  }
  // Rotate one published study per book per market day. Research supplies a
  // lead only. Never replace a loose, bound or recoverable page with a copy.
  function research(region,day) {
    if (!positive(region) || region>8 || !whole(day)) return [];
    if (!editions.has(region)) {
      const shelves=Object.keys(books).map(book=>entries(book).map(([id])=>leaf(book+':'+id)).filter(row=>
        row?.region===region && !row.entry.site && row.entry.tierName!=='Legendary' &&
        !row.entry.legend && !row.entry.legendary && !row.entry.denominator));
      editions.set(region,shelves.filter(shelf=>shelf.length));
    }
    return editions.get(region).map(shelf=>shelf[day%shelf.length]);
  }
  const leads=[
    ['a11','plant.oats','fish.harbor-sprat'],['a14','plant.clover','fish.marsh-pike'],
    ['ram','plant.carrot','fish.stream-dace'],['pony','plant.oats','fish.ferry-bream'],
    ['a28','plant.pear','fish.ash-loach'],['a30','plant.silverthorn','fish.blind-cavefish'],
    ['elk','plant.barley','fish.frost-salmon'],['a37','plant.oats','fish.the-footnote']
  ];
  const seaLeads={1:'fish.porbeagle',7:'fish.lantern-halibut'};
  function hints(region) {
    const local=leads[region-1];
    if(!local)return [];
    const targets=Object.keys(books).map((book,i)=>[book,local[i]]);
    if(seaLeads[region])targets.push(['fishing',seaLeads[region]]);
    return targets.flatMap(([book,id])=>{
      const entry=species(book,id);
      return entry?[{book,id,entry,source:'specialist:'+region}]:[];
    });
  }
  function fishingClue(entry,region,waters,origin) {
    const timed=entry.waterHabitats?.length>0;
    const candidates=waters.filter(w=>w.region===region&&(timed?
      entry.waterHabitats.includes(w.waterHabitat)&&
        (w.access==='boat'||!w.boatRequired)&&
        (w.depth==='deep'||entry.layers?.some(layer=>layer!=='deep')):
      entry.grounds.includes(w.ground)||entry.native&&w.named));
    const distance=w=>(w.x-origin.x)**2+(w.y-origin.y)**2;
    const water=candidates.sort((a,b)=>Number(b.id==='f1-pier')-Number(a.id==='f1-pier')||
      (timed?Number(a.access==='boat')-Number(b.access==='boat')||Number(!!b.charted)-Number(!!a.charted):
        Number(entry.grounds.includes(b.ground))-Number(entry.grounds.includes(a.ground)))||
      distance(a)-distance(b)||a.id.localeCompare(b.id))[0];
    if(!water)return null;
    // Mid water selects rare fish even when fishing skill makes deep-channel treasure eligible.
    return {water,cast:content.CASTS[entry.gate?1:0].n,gate:entry.gate};
  }
  // Personal overlays are independent of exploration, the household and navigation.
  // IDs survive changes in terrain. Heard areas belong to one geographic grid.
  const layers={creatures:'Animals',birds:'Birds',fishing:'Fish',plants:'Foraging'};
  const birdCatalog={}, mapCache=new WeakSet(),heardLimit=48,revisions=new WeakMap();
  const revision=slot=>(revisions.get(slot.fieldJournal)||0)+(revisions.get(slot.habitatMap)||0);
  const birdId=id=>({thermal_raven:'raven',curlew_flight:'curlew',coal_tit_winter:'coal_tit'})[id]??id;
  function installBirds(profiles){
    for(const [profile,,habitat,seasons] of profiles){
      const id=birdId(profile);
      const name=({thrush:'Song thrush',loon:'Common loon'})[id]||
        (id.charAt(0).toUpperCase()+id.slice(1)).replaceAll('_',' ');
      const bird=birdCatalog[id]??={name,profiles:[],seasons:[],habitat};
      if(!bird.profiles.includes(profile))bird.profiles.push(profile);
      bird.seasons=[...new Set([...bird.seasons,...seasons])];
    }
  }
  const layerSpecies=(book,id)=>book==='birds'?Object.hasOwn(birdCatalog,id)&&birdCatalog[id]:species(book,id);
  function atlas(slot,world){
    const old=slot.habitatMap;
    const match=old?.v===1&&old.world===world&&old.uid===slot.uid;
    if(match&&mapCache.has(old))return old;
    const data={v:1,world,uid:slot.uid,grid:activeGrid(),filters:[],pins:[],all:[],heard:{}};
    if(match){
      const [width,height]=data.grid.split('x').map(Number);
      const stamp=s=>object(s)&&typeof s.date==='string'&&s.date.length<=30&&
        ['spring','summer','autumn','winter'].includes(s.season)&&
        ['dawn','day','dusk','night'].includes(s.phase)?{date:s.date,season:s.season,phase:s.phase}:null;
      if(old.grid===data.grid)for(const id of Object.keys(birdCatalog)){
        const areas=old.heard?.[id];
        if(!Array.isArray(areas))continue;
        const found=[];
        for(const area of areas.slice(0,heardLimit)){
          if(!siteValid(area)||area.space!=='world'||area.x>=width||area.y>=height||
            area.x%24||area.y%24||!positive(area.count))continue;
          const {x,y,region,count}=area,first=stamp(area.first),last=stamp(area.last);
          if(last&&typeof area.last.clip==='string'&&birdCatalog[id].profiles.some(profile=>
            area.last.clip.startsWith('field_'+profile+'_')&&/^\d$/.test(area.last.clip.slice(7+profile.length))))
            last.clip=area.last.clip;
          if(first&&last&&!found.some(a=>a.x===x&&a.y===y&&a.region===region))
            found.push({space:'world',region,x,y,count,first,last});
        }
        if(found.length)data.heard[id]=found;
      }
      for(const k of ['filters','pins','all'])if(Array.isArray(old[k])){
        const ids=new Set();
        for(const code of old[k]){
          if(typeof code!=='string'||code.length>100)continue;
          const [book,id,...extra]=code.split(':');
          if(!Object.hasOwn(layers,book)||extra.length)continue;
          if(k==='all'?code===book:key(id)&&layerSpecies(book,id)&&
              (book==='birds'?data.heard[id]:page(slot,book,id).status!=='unrecorded'))ids.add(code);
        }
        data[k]=[...ids];
      }
    }
    mapCache.add(data);
    return slot.habitatMap=data;
  }
  function hear(data,source,{x,y,region,season,phase,date,clip}){
    const id=birdId(source);
    if(!Object.hasOwn(birdCatalog,id)||!siteValid({space:'world',x,y,region}))return false;
    const areas=data.heard[id]??=[];
    x=Math.floor(x/24)*24;y=Math.floor(y/24)*24;
    const index=areas.findIndex(a=>a.region===region&&a.x===x&&a.y===y);
    const last={date,season,phase,...(clip?{clip}:{})};
    const area=index<0?{space:'world',region,x,y,first:last,count:0}:areas.splice(index,1)[0];
    area.count=Math.min(Number.MAX_SAFE_INTEGER,area.count+1);
    area.last=last;
    areas.unshift(area);
    revisions.set(data,(revisions.get(data)||0)+1);
    if(areas.length>heardLimit)areas.pop();
    return true;
  }
  function layerInfo(slot,book,id){
    if(book!=='birds')return knowledge(slot,book,id);
    const cells=slot.habitatMap?.heard[id]||[],total=cells.reduce((n,c)=>n+c.count,0);
    return {cells,total,regions:[...new Set(cells.map(c=>c.region))],events:[],notes:[],
      rank:total?'Previously heard':'Undiscovered',status:total?'confirmed':'unrecorded'};
  }
  return {layers,atlas,hear,installBirds,birdCatalog,birdId,layerInfo,layerSpecies,revision,
    books,guideKits,price,dockCat,fishId,species,speciesId,entries,installEcology,installFishing,installWilderness,wildSource,owned,research,baseline,page,knowledge,sealed,record,hints,fishingClue,leaf,leaves,dropLeaf,collectLeaf,readLeaf,canOpen};
})();
if(typeof module!=='undefined')module.exports=FieldJournal;
