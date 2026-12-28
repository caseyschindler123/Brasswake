/* One biological identity per page. Combat templates, SQL exercises, loot keys
   and farm reservations keep their original IDs. Only alias true synonyms. */
const WildernessSpecies = (() => {
  const tiers = Object.freeze(['Common','Familiar','Uncommon','Scarce','Rare','Exceptional','Legendary']);
  const gates = Object.freeze([0,15,30,45,60,75,85,95]);
  const ratings = ['Beginner','Easy','Moderate','Challenging','Difficult','Expert','Master','Grandmaster'];
  const aliases = Object.freeze({
    a8:'a34', a17:'ram', a35:'elk',
    'white-tailed-deer':'a2', 'red-fox':'a4', 'plains-bison':'bison', buffalo:'bison',
    'green-anaconda':'anaconda', 'wild-horse':'s4'
  });
  const species = Object.create(null);
  const fish='food:fish', meat='food:meat';
  const defaultRoam = {
    solitary:[12,45], pair:[12,40], family:[15,50], herd:[45,115], flock:[20,60],
    pack:[60,150], colony:[6,20], pod:[55,160], troop:[20,70], school:[15,60]
  };
  const responses = {
    docile:'withdraw', timid:'flee', defensive:'guard', predatory:'stalk',
    territorial:'warn', aggressive:'pursue'
  };
  // Region codes are digits 1–8, in guide order (home first). Habitat tags
  // describe world terrain, distinct from the farm's precise placement tiles.
  function add(id,name,range,ground,tier,gate,food,social,group,temperament,height,habitat,options={}) {
    if (species[id] || Object.hasOwn(aliases,id)) throw new Error('Duplicate wilderness ID '+id);
    const surveyRegions=Object.freeze(Array.from(String(range),Number)), habitats=Object.freeze(ground.split(' '));
    const regions=ground==='desert'?Object.freeze([3]):surveyRegions;
    if(ground==='desert')habitat='Haverly dunes. '+habitat;
    const circle=gates.indexOf(gate)+1;
    const sprite=options.sprite ?? id, kind=options.kind || 'animal';
    const activity=options.activity || 'day', pose=options.pose || 'ground';
    const protectsYoung=options.protectsYoung ?? (temperament==='defensive' && group[1]>1);
    const behavior=options.behavior || responses[temperament];
    const reason=options.reason || (kind==='fantasy'?'Magical nature and '+temperament+' behavior':
      temperament[0].toUpperCase()+temperament.slice(1)+' behavior in the wild');
    species[id]=Object.freeze({
      id,name,kind,regions,surveyRegions,region:regions[0],habitats,habitat,activity,pose,tier,tierName:tiers[tier],
      social,group:Object.freeze(group),roam:Object.freeze(options.roam || defaultRoam[social]),
      temperament,behavior,protectsYoung,condition:options.condition || null,
      height,length:options.length ?? null,food,gate,circle,tameable:true,rating:ratings[circle-1],reason,
      sprite,ready:!!sprite,surface:options.surface ?? true,site:options.site || null
    });
  }
  // Existing actors. Gates and offerings for established farm species are
  // compatibility data. Tests compare them directly with the farm catalog.
  function wild(id,name,range,ground,tier,gate,food,social,group,temperament,height,habitat,options) {
    add(id,name,range,ground,tier,gate,food,social,group,temperament,height,habitat,{sprite:id,...options});
  }
  const night={activity:'night'}, dusk={activity:'dusk'}, twilight={activity:'twilight'};
  const swimming={pose:'water'}, flying={pose:'overhead'}, perching={pose:'perch'};
  const solitary=[1,1], pair=[1,2];
  wild('a1','Rabbit',14368,'open forest',0,0,'carrot','family',[2,5],'timid',.5,'Meadows beside low hedges',{roam:[8,25]});
  wild('a2','Deer',41368,'forest open',1,30,'clover','herd',[3,8],'timid',.81,'White-tailed deer graze at woodland edges.',{...twilight,roam:[30,90],behavior:'lead-away',protectsYoung:true});
  wild('a3','Wild Boar',4638,'forest open',1,45,'clover','family',[3,7],'defensive',.63,'Look for turned soil under old trees.',{...twilight,roam:[30,70]});
  wild('a4','Fox',148365,'forest open desert',1,30,meat,'pair',pair,'timid',.53,'Red foxes hunt along field edges.',{...twilight,roam:[40,100]});
  wild('a5','Pheasant',8341,'open forest',1,15,'oats','flock',[2,6],'timid',.52,'Long grass around fields',perching);
  wild('a6','Mountain Goat',75,'rock',2,45,'barley','herd',[3,7],'defensive',.68,'Connected rocky ledges',{roam:[25,70]});
  wild('a7','Wild Sheep',357,'open rock',1,15,'oats','herd',[3,8],'timid',.63,'Open slopes above grassland');
  wild('a09','Harbour Seal',1,'coast',3,30,fish,'colony',[2,8],'timid',.54,'Sheltered harbour shallows',swimming);
  wild('a10','Pelican',1,'coast',2,15,fish,'flock',[2,6],'docile',.68,'Tidal shores and old pilings',perching);
  wild('a11','Dock Cat',1,'coast road',0,0,fish,'solitary',solitary,'docile',.5,'Weathered quayside',{surface:false});
  wild('a12','Oystercatcher',1,'coast',0,0,fish,'flock',[2,5],'timid',.5,'Tidal beaches and banks');
  wild('a13','Grey Heron',24,'water marsh',1,30,fish,'pair',pair,'timid',.7,'Reed banks and quiet inlets',{...perching,roam:[10,35]});
  wild('a14','River Otter',24,'water marsh',2,45,'food:marshpike','family',[1,4],'timid',.5,'Shallow bends beside the reed banks',{...swimming,roam:[25,80],length:.7});
  wild('a15','Bullfrog',24,'water marsh',0,0,meat,'colony',[2,6],'timid',.5,'Muddy banks and shallow pools',dusk);
  wild('a16','Mallard',24,'water marsh',0,15,'oats','flock',[3,9],'timid',.5,'Sheltered pools and inlets',{...swimming,roam:[15,50],behavior:'lead-away',protectsYoung:true});
  wild('ram','Hill ram',3,'open rock',1,45,'carrot','herd',[3,7],'defensive',.7,'Grassy slopes',{sprite:'a17'});
  wild('a18','Badger',3,'open forest',3,45,meat,'family',[1,4],'defensive',.5,'Stony burrow banks and hedgerows',night);
  wild('a19','Grey Partridge',3,'open',0,0,'oats','flock',[3,8],'timid',.5,'Grass and hedgerow edges');
  wild('a20','Stoat',3,'open rock',1,30,meat,'solitary',solitary,'timid',.5,'Stony slopes and cover');
  wild('a21','Hedgehog',4,'open forest',0,0,meat,'solitary',solitary,'timid',.5,'Orchard edges and open meadow',dusk);
  wild('a22','Barn Owl',4,'forest',3,45,meat,'pair',pair,'timid',.52,'Sheltered eaves and branches',{...night,...perching});
  wild('a23','Greylag Goose',42,'water marsh',1,15,'oats','flock',[4,12],'defensive',.62,'Low banks and grazing meadows');
  wild('a24','Brown Hare',43,'open',0,30,'carrot','pair',pair,'timid',.5,'Meadow and orchard edges',{...twilight,roam:[8,25]});
  wild('a25','Fire Salamander',5,'rock',3,60,meat,'solitary',solitary,'timid',.5,'Sheltered rock hollows',dusk);
  wild('a26','Raven',57,'rock',1,30,meat,'flock',[2,5],'timid',.54,'Dark scree and overhanging rocks',perching);
  wild('a27','Rock Lizard',5,'rock',0,15,meat,'colony',[1,4],'timid',.5,'Dry stone and terrace margins',{behavior:'bask'});
  wild('a28','Mouflon',5,'rock',3,75,'pear','herd',[3,8],'defensive',.69,'Open terraces along the slopes');
  const cave={surface:false,activity:'any'};
  wild('a29','Horseshoe Bat',6,'cave',1,45,meat,'colony',[3,10],'timid',.5,'Sheltered cave ledges and vaults',{...cave,...flying});
  wild('a30','Olm',6,'cave',6,85,fish,'solitary',solitary,'timid',.5,'Shallow limestone pools',{...cave,...swimming});
  wild('a31','Cave Cricket',6,'cave',0,15,'oats','colony',[2,8],'timid',.5,'Dry caverns and ledges',cave);
  wild('a32','Cave Mole',6,'cave',3,60,meat,'solitary',solitary,'timid',.5,'Sheltered cave margins',cave);
  wild('a33','Arctic Fox',7,'snow rock',3,75,meat,'pair',pair,'timid',.53,'Snowy clearings and sheltered ledges',{...night,roam:[40,100]});
  wild('a34','Snow Hare',7,'snow open',1,45,'carrot','family',[2,5],'timid',.5,'Sheltered clearings and snowfields',{...twilight,roam:[8,25]});
  wild('elk','Snow elk',73,'forest open snow',2,75,'barley','herd',[4,10],'defensive',1.32,'Pine clearings and wooded foothills',{sprite:'a35',...twilight,roam:[60,120]});
  wild('a36','Ptarmigan',7,'snow rock',1,60,'oats','flock',[3,8],'timid',.5,'Rocky ledges in the snow');
  wild('a37','White Pigeon',8,'road',0,0,'oats','flock',[3,9],'docile',.5,'Cobbled lanes and stone ledges',perching);
  wild('a38','Peacock',8,'open',3,60,'oats','family',[1,4],'timid',.71,'Garden verges and courtyards');
  wild('a39','Swan',8,'water',3,75,'oats','pair',pair,'defensive',.68,'The shallow edge of ornamental water',swimming);
  wild('a40','Stray Terrier',8,'road',1,15,meat,'pair',pair,'defensive',.51,'Cobbled lanes near garden cover');

  // These share paintings with other animals. Their own IDs take priority
  // over the sprite. Their existing farm encounter rules still place them.
  const farm={surface:false};
  wild('pony','Pack pony',4,'open',0,0,'oats','family',pair,'docile',.9,'Open fields',{...farm,sprite:'s4'});
  wild('hart','Marsh hart',2,'marsh water',3,30,'clover','family',[2,4],'timid',.84,'Reed banks',{...farm,...twilight,sprite:'a2'});
  wild('courser','Cinder courser',5,'rock open',2,60,'pear','pair',pair,'timid',1.1,'Dry terraces',{...farm,sprite:'s4'});
  wild('glasshorn','Glasshorn',7,'snow rock',6,95,'glassbell','solitary',solitary,'defensive',.78,'Sheltered mountain ledges',{...farm,sprite:'a6',kind:'fantasy'});
  wild('marsh-boar','Marsh boar',2,'marsh',6,85,'clover','solitary',solitary,'defensive',.68,'Reeded banks beyond Brackwater',{...farm,sprite:'a3'});
  wild('terrace-fox','Terrace fox',5,'rock',6,95,meat,'solitary',solitary,'timid',.54,'Dry scree above Cinderwick',{...farm,...night,sprite:'a4'});

  // Ordinary bestiary entries can be observed and tamed in the wild.
  // The monster placement pass owns their combat configuration.
  const monster={kind:'monster'};
  wild('b101','Wharf Rat',1,'coast',0,0,'oats','colony',[2,5],'timid',.5,'Coils of rope on the wharf',{...monster,...night});
  wild('b102','Harbor Gull',1,'coast',0,0,fish,'flock',[3,8],'docile',.54,'Look for gulls following fishing boats.',{...monster,...perching});
  wild('b103','Shore Crab',1,'coast',0,15,fish,'colony',[1,5],'defensive',.5,'Rocks along the tidal shore',monster);
  wild('b202','Bog Leech',2,'water marsh',1,45,meat,'colony',[1,4],'aggressive',.5,'Pools among reeds',{...monster,...swimming});
  wild('b203','Pale Mite',2,'forest marsh',2,30,'clover','colony',[2,5],'defensive',.5,'Dry reeds around flooded trees',monster);
  wild('b204','Dusk Moth',2,'forest marsh',2,15,'clover','flock',[2,6],'timid',.5,'Damp thickets around dusk',{...monster,...flying,...dusk});
  wild('b205','Fen Toad',2,'water marsh',1,30,meat,'pair',pair,'defensive',.5,'Roots along shallow banks',monster);
  wild('b302','Gold Slug',3,'open',2,15,'carrot','pair',pair,'defensive',.5,'Low grass on damp slopes',monster);
  wild('b303','Fell Hawk',3,'rock',2,45,meat,'pair',pair,'predatory',.58,'High ledges above fields',{...monster,...flying});
  wild('b403','Grey Wolf',4,'forest',2,60,meat,'pack',[2,5],'predatory',.61,'Woodland edges near the river',{...monster,...twilight,length:.9});
  wild('b502','Ember Moth',5,'open',2,30,'pear','flock',[2,6],'timid',.5,'Warm terraces after dark',{...monster,...flying,...night});
  wild('b503','Brass Beetle',5,'open rock',2,30,'pear','colony',[1,4],'defensive',.5,'Dry open ground between vents',monster);
  wild('b504','Cinder Spider',5,'rock',2,60,meat,'solitary',solitary,'predatory',.58,'Silk around forge vents',{...monster,behavior:'ambush'});
  wild('b801','Ink Ooze',8,'water',3,75,fish,'solitary',solitary,'aggressive',.54,'Dark pools near the archives',{...monster,reason:'It spreads quickly when disturbed.'});

  // Preserve owned stock. These IDs describe the animals, and never permit
  // recruiting another household's animals. Horses use their own renderer.
  const pasture={surface:false,site:'pasture'};
  wild('s1','Cow',34,'open',1,15,'oats','herd',[3,9],'defensive',.95,'Open cattle pasture',pasture);
  wild('s2','Hen',34,'open',0,0,'oats','flock',[3,8],'docile',.5,'Meadow margins near farms',pasture);
  wild('s3','Pig',34,'open',1,15,'carrot','family',[2,6],'defensive',.55,'Shady ground around farms',pasture);
  wild('s4','Wild Horse',3,'open',2,45,'oats','herd',[4,10],'timid',1.1,'Wide grassy pastures',{...pasture,roam:[50,120]});
  wild('s5','Sheepdog',3,'open',1,15,meat,'pair',pair,'defensive',.57,'Hillside pastures',pasture);
  wild('s6','Duck',4,'water',0,0,'oats','flock',[3,9],'docile',.5,'Ponds in the lake country',{...pasture,...swimming});
  wild('s7','Crow',34,'forest open',1,30,'oats','flock',[2,7],'timid',.5,'Trees above fields',{...pasture,...perching});
  wild('s8','Donkey',34,'open',1,30,'carrot','pair',pair,'docile',.84,'Dry grazing land',pasture);

  const magic={kind:'fantasy'};
  add('sea-lion','Sea Lion',1,'coast',2,45,fish,'colony',[5,15],'defensive',.67,'Rock shelves above the tide',swimming);
  add('dolphin','Dolphin',1,'coast',2,45,fish,'pod',[3,8],'docile',.55,'Open water beyond the harbor',{...swimming,length:1.45});
  add('sandpiper','Sandpiper',1,'coast',0,15,'oats','flock',[4,10],'timid',.5,'At low tide they run along wet sand.');
  add('hermit-crab','Hermit Crab',1,'coast',1,15,fish,'colony',[1,5],'timid',.5,'Empty shells on sandy beaches');
  add('sea-turtle','Sea Turtle',1,'coast',3,30,'clover','solitary',solitary,'docile',.5,'Quiet coves near deep water',swimming);
  add('raccoon','Raccoon',1,'forest',1,30,fish,'family',[1,4],'defensive',.52,'Oak woods near the town wall',night);
  add('red-squirrel','Red Squirrel',18,'forest',0,15,'oats','pair',pair,'timid',.5,'Mature oak groves');
  add('lantern-seal','Lantern Seal',1,'coast',5,75,fish,'family',[1,3],'timid',.55,'Look for lights under the waves after dark.',{...magic,...swimming,...night});
  add('kelp-pony','Kelp Pony',1,'coast',5,75,'clover','pair',pair,'timid',.85,'Beds of kelp in sheltered shallows',{...magic,...swimming});
  add('shellback','Shellback',1,'coast',5,85,fish,'solitary',solitary,'defensive',1.15,'Moving gardens on the outer shore',magic);

  add('capybara','Capybara',2,'marsh water',1,15,'clover','family',[4,10],'timid',.56,'Grazing banks along slow channels',{...swimming,roam:[15,65],behavior:'lead-away',protectsYoung:true});
  add('scarlet-ibis','Scarlet Ibis',2,'marsh',2,30,fish,'flock',[4,12],'timid',.55,'Shallow tidal flats',perching);
  add('tree-frog','Tree Frog',2,'marsh forest',0,15,meat,'colony',[2,8],'timid',.5,'Wet leaves after rain',{...night,condition:'rain'});
  add('water-viper','Water Viper',2,'marsh',3,60,meat,'solitary',solitary,'defensive',.5,'Exposed reed roots',dusk);
  add('monkey','Monkey',2,'forest',2,45,'pear','troop',[4,10],'defensive',.57,'High branches above flooded ground');
  add('piranha','Piranha',2,'water',3,60,meat,'school',[4,12],'predatory',.5,'Deep freshwater pools',swimming);
  add('giant-river-otter','Giant River Otter',2,'water',3,60,fish,'family',[3,7],'defensive',.56,'Fast bends beside muddy banks',{...swimming,length:1.08});
  add('muskrat','Muskrat',2,'marsh water',1,15,'clover','family',[1,5],'timid',.5,'Reed houses on still pools',{...swimming,...dusk});
  add('water-snake','Water Snake',2,'marsh water',2,45,fish,'solitary',solitary,'timid',.5,'Fallen trees across shallow channels',swimming);
  add('caiman','Caiman',2,'marsh water',3,75,fish,'solitary',solitary,'territorial',.54,'Sunny banks beside slow river bends',{...swimming,length:1.8,behavior:'bask'});
  add('anaconda','Green Anaconda',2,'water marsh',4,75,meat,'solitary',solitary,'predatory',.5,'Check the roots of old trees along slow freshwater channels.',{...swimming,...dusk,length:3.25,roam:[25,85],behavior:'ambush'});
  add('jaguar','Jaguar',2,'forest',4,75,meat,'solitary',solitary,'predatory',.63,'Deep forest near flooded margins',{...night,length:1.15,roam:[80,180]});
  add('orchidmaw','Orchidmaw',2,'marsh',5,85,fish,'solitary',solitary,'predatory',.65,'Watch for flowers drifting upstream.',{...magic,...swimming,length:2,behavior:'ambush'});
  add('lantern-frog','Lantern Frog',2,'marsh',4,30,meat,'colony',[3,10],'timid',.5,'They glow along the reed beds on wet summer nights.',{...magic,...night,condition:'summer-rain'});
  add('mire-serpent','Mire Serpent',2,'water',6,95,meat,'solitary',solitary,'aggressive',.9,'A wide wake crosses deep river water before it rises.',{...magic,...swimming,length:6.5});
  add('mangrove-walker','Mangrove Walker',2,'marsh',5,85,'duskflower','pair',pair,'defensive',1.25,'Among the tangled roots of tidal inlets',magic);

  add('bison','Plains Bison',3,'open',2,60,'clover','herd',[6,16],'defensive',1.1,'On open grassland, watch for dust behind the herd.',{length:1.7,roam:[70,180],reason:'A bull may charge when you approach a calf.'});
  add('pronghorn','Pronghorn',3,'open',2,45,'oats','herd',[5,12],'timid',.72,'Open grassland below the hills');
  add('prairie-dog','Prairie Dog',3,'open',1,15,'carrot','colony',[4,9],'timid',.5,'Clusters of low mounds',{behavior:'burrow'});
  add('coyote','Coyote',3,'open',2,60,meat,'pack',[1,4],'predatory',.55,'Long grass beside burrows',dusk);
  add('golden-eagle','Golden Eagle',37,'rock',3,45,meat,'pair',pair,'predatory',.62,'Crags above open hills and mountain ridges',flying);
  add('quail','Quail',3,'open',1,15,'oats','flock',[5,12],'timid',.5,'Dense grass along field edges');
  add('field-mouse','Field Mouse',3,'open',0,0,'oats','family',[1,4],'timid',.5,'Tall dry grass',twilight);
  add('thunderhorn','Thunderhorn',3,'open',5,85,'barley','herd',[2,6],'defensive',1.24,'Their horns crackle as a storm approaches.',{...magic,condition:'storm',length:1.8,roam:[70,180]});
  add('sunmane','Sunmane',3,'open',5,85,'oats','herd',[2,5],'timid',1.15,'At dusk their manes catch the last sunlight.',{...magic,...dusk});
  add('burrowing-drake','Burrowing Drake',3,'open',4,75,meat,'pair',pair,'predatory',.6,'Around prairie dog burrows',{...magic,behavior:'burrow'});

  add('beaver','Beaver',4,'water',1,30,'clover','family',[2,5],'defensive',.51,'Look for gnawed branches beside streams.',{...swimming,...twilight});
  add('crane','Crane',48,'water marsh',2,30,fish,'pair',pair,'timid',.78,'Reedy shallows or garden ponds',perching);
  add('freshwater-turtle','Freshwater Turtle',4,'water',1,15,'clover','colony',[1,4],'timid',.5,'Sunlit logs at the water’s edge',{...swimming,behavior:'bask'});
  add('snapping-turtle','Snapping Turtle',4,'water',3,60,fish,'solitary',solitary,'defensive',.5,'Muddy shallows under low branches',swimming);
  add('kingfisher','Kingfisher',4,'water',1,30,fish,'pair',pair,'timid',.5,'Branches that hang over streams',perching);
  add('black-bear','Black Bear',4,'forest',3,75,fish,'family',[1,3],'defensive',.81,'Berry patches and forest streams',{roam:[80,180]});
  add('woodpecker','Woodpecker',4,'forest',1,15,'oats','pair',pair,'timid',.5,'Old trunks on the edge of a clearing',perching);
  add('dragonfly','Dragonfly',4,'water',0,15,meat,'pair',pair,'timid',.5,'Sunny pools with low reeds',flying);
  add('mist-stag','Mist Stag',4,'forest water',5,85,'clover','pair',pair,'timid',1,'Look beside forest streams on foggy mornings.',{...magic,activity:'dawn',condition:'fog'});
  add('river-kelpie','River Kelpie',4,'water',5,85,fish,'solitary',solitary,'predatory',1.07,'Deep reaches below the lake outlet',{...magic,...swimming});
  add('reed-sprite','Reed Sprite',4,'marsh water',4,45,'clover','flock',[2,6],'timid',.5,'Lights among the rushes by the river',{...magic,...flying,...dusk});

  add('giant-monitor','Giant Monitor',5,'rock',3,60,meat,'solitary',solitary,'territorial',.53,'Broad basalt ledges in the sun',{length:1.5,behavior:'bask'});
  add('basalt-gecko','Basalt Gecko',5,'rock',0,15,meat,'colony',[2,4],'timid',.5,'Cracks in warm stone',{behavior:'bask'});
  add('volcanic-tortoise','Volcanic Tortoise',5,'rock',2,15,'pear','pair',pair,'docile',.64,'Rocky terraces by cool springs');
  add('scorpion','Scorpion',51348,'rock desert',2,60,meat,'solitary',solitary,'defensive',.5,'Dry stone and sandy hollows',night);
  add('cliff-swallow','Cliff Swallow',5,'rock',1,15,meat,'colony',[4,12],'timid',.5,'Nests on sheltered cliff faces',flying);
  add('black-vulture','Black Vulture',5,'rock',2,45,meat,'flock',[2,5],'timid',.6,'Open basalt below cliffs',{...flying,behavior:'scavenge'});
  add('ash-viper','Ash Viper',5,'rock',3,60,meat,'solitary',solitary,'defensive',.5,'Hollows in dark volcanic scree',dusk);
  add('obsidian-drake','Obsidian Drake',5,'rock',5,85,meat,'solitary',solitary,'territorial',1.15,'Glass scales reflect the light along cooled lava ridges.',magic);
  add('magma-tortoise','Magma Tortoise',5,'rock',5,85,'pear','solitary',solitary,'defensive',1.34,'Glowing cracks move slowly over black stone.',magic);
  add('cinder-skink','Cinder Skink',5,'rock',4,60,'pear','colony',[1,4],'timid',.5,'Follow sparks across the warm ash.',magic);
  add('furnace-ram','Furnace Ram',5,'rock',5,85,'pear','herd',[2,5],'defensive',.94,'Their horns glow on the upper terraces.',magic);
  add('ash-phoenix','Ash Phoenix',5,'rock',6,95,'duskflower','solitary',solitary,'territorial',1.5,'High above the vents during volcanic activity',{...magic,...flying,condition:'volcanic'});

  add('pine-marten','Pine Marten',68,'forest',2,45,meat,'solitary',solitary,'timid',.5,'Sheltered groves with fallen trunks',twilight);
  add('porcupine','Porcupine',6,'forest',2,30,'carrot','pair',pair,'defensive',.5,'Fungus beds beneath the trees',night);
  add('lynx','Lynx',6,'forest',3,60,meat,'solitary',solitary,'predatory',.58,'Quiet gaps in dense woods',twilight);
  add('stag-beetle','Stag Beetle',6,'forest',1,15,'pear','colony',[1,5],'defensive',.5,'Rotting logs and old roots');
  add('glowworm','Glowworm',6,'forest',1,15,'pear','colony',[3,10],'docile',.5,'Lights under mushroom caps',night);
  add('giant-millipede','Giant Millipede',6,'forest',2,30,'carrot','pair',pair,'timid',.5,'Damp leaf litter');
  add('flying-squirrel','Flying Squirrel',6,'forest',2,30,'oats','family',[1,4],'timid',.5,'High branches near clearings',{...flying,...night});
  add('sporeback','Sporeback',6,'forest',4,75,'silverthorn','family',[2,6],'defensive',.72,'When startled they scatter spores across the forest floor.',magic);
  add('crystal-antler-deer','Crystal Antler Deer',6,'forest',5,85,'silverthorn','herd',[2,5],'timid',1,'Secluded groves near crystal seams',{...magic,...twilight});
  add('glasswing-moth','Glasswing Moth',6,'forest rock',4,15,'pear','flock',[2,7],'timid',.5,'Wings flash above exposed crystals after dark.',{...magic,...night,...flying});
  add('moss-giant','Moss Giant',6,'forest',5,85,'silverthorn','solitary',solitary,'docile',1.85,'Watch for moving hills in wet woodland.',magic);

  add('caribou','Caribou',7,'snow',2,45,'barley','herd',[8,20],'timid',1.18,'Open snowfields between pine stands',{roam:[90,220],behavior:'migrate'});
  add('musk-ox','Musk Ox',7,'snow',3,60,'barley','herd',[4,9],'defensive',.88,'Valleys below snowy ridges',{behavior:'circle'});
  add('moose','Moose',7,'forest water',3,60,'barley','family',pair,'defensive',1.52,'Wet lowland forest');
  add('snowy-owl','Snowy Owl',7,'snow',3,45,meat,'solitary',solitary,'predatory',.57,'Open snowfields near dusk',{...twilight,...flying});
  add('wolverine','Wolverine',7,'forest snow',3,60,meat,'solitary',solitary,'aggressive',.51,'Under cover near the tree line',{behavior:'scavenge'});
  add('snow-leopard','Snow Leopard',7,'snow rock',4,75,meat,'solitary',solitary,'predatory',.63,'High crags along snowy ridges',twilight);
  add('arctic-wolf','Arctic Wolf',7,'snow forest',3,60,meat,'pack',[3,6],'predatory',.66,'Snowfields along the forest edge',{...twilight,length:.96});
  add('marmot','Marmot',7,'rock',1,30,'carrot','colony',[3,8],'timid',.5,'Burrows below rocky ledges',{behavior:'burrow'});
  add('mountain-lion','Mountain Lion',7,'rock forest',4,75,meat,'solitary',solitary,'predatory',.67,'Rocky slopes above the tree line',dusk);
  add('polar-bear','Polar Bear',7,'coast',4,85,fish,'family',[1,3],'defensive',.9,'Frozen coastline only',{condition:'frozen-coast',roam:[80,180]});
  add('aurora-wolf','Aurora Wolf',7,'snow',5,85,meat,'pack',[2,5],'predatory',.66,'Their coats shine under the northern lights.',{...magic,...night,condition:'aurora'});
  add('frosthorn-elk','Frosthorn Elk',7,'forest snow',5,85,'barley','herd',[2,6],'defensive',1.44,'Ice clings to their antlers in the high valleys.',magic);
  add('snow-wyrmling','Snow Wyrmling',7,'snow',4,75,meat,'pair',pair,'timid',.5,'Narrow tracks bulge beneath fresh snow.',{...magic,behavior:'burrow'});
  // The dungeon mammoth retains its unique combat and reward identity.
  add('wild-rime-mammoth','Wild Rime Mammoth',7,'snow',6,95,'glassbell','family',[1,3],'defensive',2.15,'Wide valleys beyond the tree line',magic);

  add('fallow-deer','Fallow Deer',8,'forest open',1,30,'clover','herd',[3,8],'timid',.77,'Open woodland near fields',{...twilight,behavior:'lead-away',protectsYoung:true});
  add('red-deer','Red Deer',8,'forest',2,45,'clover','herd',[4,10],'timid',.89,'Old woods beyond the last farm',{...twilight,behavior:'lead-away',protectsYoung:true});
  add('red-kite','Red Kite',8,'open',2,45,meat,'pair',pair,'predatory',.55,'Circling cultivated fields',flying);
  add('gilded-stag','Gilded Stag',8,'forest',5,85,'clover','solitary',solitary,'timid',1.15,'Branching golden antlers catch the first light.',{...magic,activity:'dawn'});
  add('porcelain-crane','Porcelain Crane',8,'water',5,75,fish,'pair',pair,'timid',.82,'Look closely at the statues beside garden ponds.',{...magic,...perching});
  add('marble-lion','Marble Lion',8,'open rock',5,95,meat,'pair',pair,'territorial',.95,'Old stone paths around ruins',magic);
  add('paperfinch','Paperfinch',8,'forest open',4,30,'oats','flock',[3,7],'timid',.5,'They flutter like folded paper near the gardens.',{...magic,...flying});

  // Desert is a terrain layer within these regions. Large grazers need
  // connected space for the whole group. Cooler and warmer patches differ.
  const desert=13458;
  add('oryx','Oryx',desert,'desert',2,45,'barley','herd',[4,10],'defensive',1,'Open dry plains between dunes',{condition:'extensive'});
  add('gazelle','Gazelle',desert,'desert',1,30,'clover','herd',[5,14],'timid',.7,'Dry grassland near desert water',{condition:'extensive'});
  add('wild-camel','Wild Camel',desert,'desert',3,45,'oats','herd',[3,8],'defensive',1.31,'Broad desert routes between water holes',{condition:'extensive'});
  add('fennec-fox','Fennec Fox',desert,'desert',2,30,meat,'family',[2,5],'timid',.5,'Cool hollows in the dunes',night);
  add('jerboa','Jerboa',desert,'desert',0,15,'oats','pair',pair,'timid',.5,'Open sand after dark',night);
  add('sidewinder','Sidewinder',desert,'desert',3,60,meat,'solitary',solitary,'defensive',.5,'Slanting tracks across the sand',twilight);
  add('desert-tortoise','Desert Tortoise',desert,'desert',2,15,'carrot','solitary',solitary,'docile',.5,'Shady rocks at the feet of dunes');
  add('sand-monitor','Sand Monitor',desert,'desert',2,60,meat,'solitary',solitary,'predatory',.5,'Hot sand near rocky outcrops',{length:1.2});
  add('vulture','Vulture',desert,'desert',2,45,meat,'flock',[2,5],'timid',.6,'Open sand near carcasses',{...flying,behavior:'scavenge'});
  add('sandgrouse','Sandgrouse',desert,'desert',1,15,'oats','flock',[4,10],'timid',.5,'They fly to water at first light.',{...flying,activity:'dawn'});
  add('caracal','Caracal',desert,'desert',3,60,meat,'solitary',solitary,'predatory',.53,'Dune edges and sparse scrub',dusk);
  add('dune-ray','Dune Ray',desert,'desert',4,75,fish,'pair',pair,'timid',.59,'Look for ripples under still sand.',{...magic,behavior:'burrow'});
  add('glass-scorpion','Glass Scorpion',desert,'desert',5,85,meat,'solitary',solitary,'aggressive',.67,'Sunlight flashes from its claws.',magic);
  add('mirage-gazelle','Mirage Gazelle',desert,'desert',5,75,'clover','herd',[2,5],'timid',.75,'In the afternoon heat one gazelle can look like many.',{...magic,condition:'heat'});
  add('sand-wyrm','Sand Wyrm',desert,'desert',6,95,meat,'solitary',solitary,'aggressive',1.25,'The dune shakes before the wyrm breaks through.',{...magic,length:5.5,behavior:'ambush'});
  add('sunscale-basilisk','Sunscale Basilisk',desert,'desert',5,85,meat,'solitary',solitary,'territorial',.85,'Warm rocks above the dunes',{...magic,behavior:'bask'});

  // Lair and dungeon animals have independent identities even when the
  // dungeon reuses an unrelated creature's exercise or image. No wild
  // spawner can move these actors or award their loot. This table rates
  // species only. Named, owned, mission and boss instances stay protected.
  const sites = [
    [1, 'Wrecks below Tallyport', [
      ['d11','Bilge Scavenger',30,.5,meat], ['anchor-crab','Anchor Crab',60,.75,fish],
      ['keelbreaker','Keelbreaker Leviathan',95,2.4,fish], ['cellar-rat','Cellar Rat',15,.5,'oats']
    ]],
    [2, 'Flooded passages and leech pools', [
      ['d21','Sluice Stalker',60,.7,meat], ['l09','Giant Leech',60,.6,meat],
      ['mire-crocodile','Mire Crocodile',75,.6,fish,2.2], ['root-strangler','Root Strangler',75,.88,meat],
      ['flood-eel','Flood Eel',75,.5,fish,1.8], ['weir-hydra','Weir Hydra',95,2.2,meat],
      ['reedback-leech','Reedback Leech',60,.55,meat], ['sluice-maw','Sluice Maw',75,.68,fish]
    ]],
    [3, 'Underground barrows', [
      ['tomb-beetle','Tomb Beetle',30,.5,'carrot'], ['cairn-hound','Cairn Hound',75,.83,meat],
      ['great-cairn-hound','Great Cairn Hound',85,1.02,meat]
    ]],
    [4, 'Root tunnels below the lake country', [
      ['d41','Root Crawler',45,.59,meat], ['d42','Silk Widow',75,.74,meat],
      ['burrow-bat','Burrow Bat',45,.5,meat], ['blind-burrower','Blind Burrower',60,.88,meat],
      ['silk-hunter','Silk Hunter',75,.77,meat], ['hollowback','Hollowback Centipede',85,.67,meat,1.6],
      ['root-dragon','Root Dragon',95,2.1,meat], ['silk-weaver','Silk Weaver',75,.79,meat],
      ['hedge-stalker','Hedge Stalker',75,.74,meat]
    ]],
    [5, 'Volcanic roosts and foundry passages', [
      ['l13','Wyvern',85,1.6,meat], ['l14','Red Dragon',95,2.75,meat],
      ['d51','Furnace Hound',75,.72,meat], ['cinder-mouse','Cinder Mouse',15,.5,'oats'],
      ['bellows-drake','Bellows Drake',85,1.2,meat], ['iron-mantis','Iron Mantis',75,.94,meat],
      ['cinder-drake','Cinder Drake',85,1.18,meat], ['ashwing-wyvern','Ashwing Wyvern',85,1.65,meat],
      ['ashwing-dragon','Ashwing Dragon',95,2.8,meat]
    ]],
    [46, 'Silk nests in rock tunnels', [
      ['l10','Giant Spider',75,.75,meat], ['l11','Spider Broodmother',85,1.1,meat]
    ]],
    [6, 'Crystal caverns', [
      ['d61','Shardling',60,.62,'silverthorn'], ['cave-moth','Cave Moth',30,.5,'pear'],
      ['quartz-beetle','Quartz Beetle',30,.5,'pear'], ['chime-bat','Chime Bat',60,.55,meat],
      ['geode-wyrm','Geode Wyrm',95,1.4,meat,3]
    ]],
    [7, 'Frozen galleries and winter dens', [
      ['l21','Winter Wolf',60,.65,meat], ['l22','Snow Lynx',75,.6,meat],
      ['l24','Great White Wolf',85,.89,meat], ['d71','Rime Wolf',75,.68,meat],
      ['snow-rat','Snow Rat',15,.5,'oats'], ['shelf-stalker','Shelf Stalker',75,.72,meat],
      ['rime-mammoth','Rime Mammoth',95,2.2,'barley']
    ]],
    [8, 'Archive stacks', [
      ['l29','Ink Hound',75,.7,meat], ['d82','Ink Familiar',75,.6,fish],
      ['bookworm','Bookworm',15,.5,'oats'], ['paper-moth','Paper Moth',45,.5,'pear'],
      ['redactor','Redactor',85,.95,fish]
    ]]
  ];
  // Independent animals sometimes leave the den. These are new surface
  // lives, never the inhabitants of a particular camp, plot or dungeon.
  const outskirts={
    1:['coast','Tidal banks near the wrecks'],
    2:['water','Reed-lined pools and river bends'],
    3:['rock open','Open slopes and stony banks above the barrows'],
    4:['forest open','Woodland and grass above the root tunnels'],
    5:['rock desert open','Dry terraces and volcanic slopes'],
    46:['forest rock','Woodland and stony slopes near silk nests'],
    6:['rock open','Ledges and clear ground outside the caverns'],
    7:['snow rock','Snowfields and alpine ledges'],
    8:['forest open','Garden margins outside the archives']
  };
  const swimmers=new Set(['keelbreaker','l09','mire-crocodile','flood-eel','reedback-leech','sluice-maw']);
  const fliers=new Set(['cave-moth','chime-bat','burrow-bat','paper-moth']);
  for(const [regions,den,rows] of sites) {
    for(const [id,name,gate,height,food,length] of rows) {
      const [ground,habitat]=outskirts[regions];
      const pack=['l21','l24','d71','l29','d51','cairn-hound','great-cairn-hound'].includes(id);
      const temperament=food===meat||food===fish?'predatory':'defensive';
      const pose=swimmers.has(id)?'water':fliers.has(id)?'overhead':'ground';
      const tier=gate>=95?6:gate>=85?5:gate>=60?4:3;
      add(id,name,regions,ground,tier,gate,food,pack?'pack':'solitary',pack?[2,5]:solitary,
        temperament,height,habitat,{...cave,...monster,site:den,pose,length});
    }
  }

  // Unknown IDs fail closed. A lookup by an encounter's art fallback or
  // question template would allow e.g. a Smuggler to be tamed as a gull.
  const exceptions=Object.create(null);
  function exclude(reason,ids) {
    for(const id of ids.split(' ')) exceptions[id]=reason;
  }
  exclude('humanoid','b104 b201 b301 b401 b601 b701 b803 l01 l02 l03 l04 l05 l06 l07 l08 l12 l15 l16 l17 l18 l19 l20 l23 l30 l31 l32 d12 d22 d31 d32 d52 d62 d72 wreck-diver drowned-bailiff wreck-siren oathbound-knight marrow-stalker funeral-bellringer ossuary-giant spore-shepherd crucible-tender echo-hunter prism-weaver cove-sentry wreck-hook barnacle-warden barrow-champion vent-custodian');
  exclude('spirit','b304 b402 b404 b602 b603 b702 b704 b802 bell-wraith deep-seam-shade whiteout-stalker charter-wraith');
  exclude('construct','b501 b604 b703 b804 l25 l26 l27 l28 d81 drowned-colossus rivet-thrower iron-ram walking-furnace glacier-seer brass-bailiff iron-librarian slag-ram kiln-sentinel dross-breaker foundry-juggernaut charter-enforcer vault-tome-golem registry-automaton');
  exclude('protected','k1 k2 k3 k4 k5 k6 k7 k8 boss1 boss2 boss3 boss4 boss5 boss6 boss7 boss8 deep1 deep2 deep3 deep4 deep5 deep6 deep7 borrowers-wraith seal1-1 seal1-2 seal2-1 seal2-2 seal3-0 seal3-2 seal4-0 seal4-2 seal5-0 seal5-1 seal6-0 seal6-1 seal7-0 seal7-1 seal8-0 seal8-1 seal8-2');
  Object.freeze(exceptions);

  Object.freeze(species);
  const surface=Object.values(species).filter(p=>p.surface && p.ready);
  function canonical(id) {
    if (typeof id!=='string') return null;
    if (Object.hasOwn(aliases,id)) return aliases[id];
    return Object.hasOwn(species,id) ? id : null;
  }
  const get=id=>species[canonical(id)] || null;
  const eligible=id=>get(id)?.tameable===true;
  function forRegion(region,habitat,survey=false) {
    return surface.filter(p=>{
      if (!(survey?p.surveyRegions:p.regions).includes(region) || (habitat && !p.habitats.includes(habitat))) return false;
      if (p.id==='a4' && habitat) {
        if (region===5) return habitat==='desert';
        if (region===6 && habitat==='desert') return false;
      }
      return true;
    });
  }
  return Object.freeze({species,aliases,exceptions,get,canonical,eligible,forRegion,tiers,gates});
})();
if (typeof module!=='undefined') module.exports=WildernessSpecies;
