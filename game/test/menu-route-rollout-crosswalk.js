'use strict';

// Historical labels are from 70ae04f4's UI routes register. Each row below
// resolves a live route declaration. The fixture still has to exercise the
// original state and reachability path before it earns runtime coverage.
const resolved = {};
function route(source, pageId, ids, options = {}) {
  for (const id of ids.split(' ')) {
    if (Object.hasOwn(resolved, id)) throw Error('Duplicate rollout mapping ' + id);
    resolved[id] = {source, kind: 'page', pageId, ...options};
  }
}

// These native Story panels contain actionable UI. A scene outcome can prove
// reachability, while viewport geometry must still be measured on the panel.
for (const [id, phase, interactive, gesture, outcome] of [
  ['M009', 'rescue', false, 'boat.rescue', 'The rescue advances to Tamsin’s naming prompt.'],
  ['M010', 'name', true, 'boat.name', 'Tamsin uses the chosen name in her next question.'],
  ['M011', 'home', true, 'boat.home', 'Sunspire is saved and the recognition passage opens.'],
]) resolved[id] = {kind: 'scene', source: 'prologue.js: native onboarding panel', geometry: 'required',
  nativePanel: {id: 'onboard', phase, interactive}, gesture, outcome};

route('game.js: authored Marigold cargo and optional Tamsin pier guidance', 'dialogue.story', 'M012 M013');
route('menu_guidance.js: activity choices', 'dialogue.activity', 'M020');
route('menu_guidance.js: persistent letter passages', 'journal.letter', 'M021');
route('menu_market.js: Healer Services offers paid wound treatment', 'shop.healer', 'M112', {section: 'services', entryPoint: 'healer', commands: [{pageId: 'shop.healer', actionId: 'service', command: 'service', targetId: 'bind-wounds'}]});
route('menu_dialogue.js: tavern directory', 'services.town', 'M113', {entryPoint: 'tavern'});
route('menu_dialogue.js: harbor lookout', 'town.harbor', 'M116', {entryPoint: 'lookout'});
route('menu_dialogue.js: registrar reward, rival challenge, and sponsorship replies', 'town.rivals', 'M118 M119 M120');
route('game.js: registered scene contact picker', 'dialogue.story', 'M121');
route('menu_dialogue.js: household greeting and errand replies', 'dialogue.resident', 'M122 M123');
route('menu_places_host.js: local town conversations', 'dialogue.town', 'M125', {entryPoint: 'npc'});
route('game.js: authored town quest offer and terms', 'dialogue.story', 'M126');

route('menu_travel.js: live map workspace with distinct native map layers', 'map', 'M025 M027 M028', {entryPoint: 'map'});
route('menu_travel.js: guide sketch entry', 'map', 'M029', {entryPoint: 'guide-sketch'});
route('menu_travel.js: ferry actor and crossing offer', 'travel.ferry', 'M031', {entryPoint: 'ferry'});
route('menu_travel.js: atlas display', 'map.atlas', 'M032', {entryPoint: 'atlasdisplay'});
route('menu_travel.js: cartographer contact', 'map.cartographer', 'M033', {entryPoint: 'cartographer'});
route('menu_travel.js: wall chart', 'map.chart', 'M034', {entryPoint: 'regionchart'});
route('menu_travel.js: hunting directory', 'map.hunting', 'M035', {entryPoint: 'hunt-directory'});
route('menu_housing.js: architect catalogue', 'estate.architect', 'M175', {entryPoint: 'architect'});
route('menu_housing.js: quoted plan and payment', 'estate.quote', 'M176', {entryPoint: 'quoteestate'});
route('menu_housing.js: deed placement state', 'estate.placement', 'M177', {entryPoint: 'placedeed'});
route('menu_places_host.js: owned home management', 'estate.manage', 'M178', {entryPoint: 'manage-home'});
route('menu_places_host.js: legacy cottage storage', 'estate.storage', 'M179', {entryPoint: 'legacy-cottage'});
route('menu_housing.js: furnishing placement state', 'estate.placement', 'M184', {entryPoint: 'furnishselect'});
route('menu_places_host.js: woodworker furniture catalogue', 'estate.shop', 'M181', {entryPoint: 'woodworker'});
route('menu_places_host.js: household furnishing routes', 'estate.furnish', 'M182', {entryPoint: 'house-interior'});
route('menu_places_host.js: household furnishing routes', 'estate.furnish', 'M183', {entryPoint: 'house-furnish'});
route('menu_places_host.js: household recovery entry', 'estate.recovery', 'M185', {entryPoint: 'house-recovery'});

route('menu_character.js: inspected skill, point controls and attribute details', 'character.detail', 'M037 M038 M044', {entryPoint: 'character.inspect'});
route('menu_character.js: staged point review', 'character.review', 'M039', {entryPoint: 'character.review'});
route('menu_character.js: Character stats section', 'character', 'M042', {section: 'stats'});
route('menu_character.js: Character development section', 'character', 'M043', {section: 'development'});
route('menu_character.js: combat action loadout slots', 'character.loadout', 'M045', {entryPoint: 'character.loadout'});
route('game.js: registered spare equipment for a slot', 'bag.slot', 'M049', {entryPoint: 'bag.equipment.slot'});
route('menu_bag.js: item inspection and ready consumable commands', 'bag.item', 'M047 M048 M050 M051 M055 M057', {entryPoint: 'bag.inspect'});
route('menu_bag.js: actual field stack rows', 'bag.items', 'M056', {entryPoint: 'hud.bag', section: null});
route('menu_places_host.js: inspect carried furniture', 'estate.fitting', 'M059', {entryPoint: 'baghousegood'});
route('menu_places_host.js: inspect owned blueprint deed', 'estate.deed', 'M060', {entryPoint: 'bagdeed'});

route('menu_ledger.js: Ledger Progress section', 'ledger.progress', 'M061', {section: 'progress'});
route('menu_ledger.js: sandbox workspace and its own editor/result states', 'ledger.progress', 'M063 M064 M065', {section: 'sandbox'});
route('menu_ledger.js: Sandbox table index', 'ledger.sandbox.tables', 'M067', {entryPoint: 'open.ledger.sandbox.tables'});
route('menu_ledger.js: individual table data', 'ledger.sandbox.table', 'M068', {entryPoint: 'open.ledger.sandbox.table'});
route('menu_ledger.js: Exam practice before starting a round', 'ledger.exams.practice', 'M069', {entryPoint: 'open.ledger.exams.practice'});
route('menu_ledger.js: native-free SQL help destination', 'ledger.help', 'M070', {entryPoint: 'open.ledger.help'});
route('menu_ledger.js: Lessons section with learning choices', 'ledger.progress', 'M074', {section: 'lessons'});
route('menu_ledger.js: specialist lesson directory', 'ledger.lessons.specialist', 'M075');
route('menu_ledger.js: individual lesson and prerequisite reader', 'ledger.lessons.reader', 'M076 M078', {entryPoint: 'open.ledger.lessons.reader'});
route('menu_ledger.js: guided lesson workspace', 'ledger.lessons.practice', 'M077', {entryPoint: 'open.ledger.lessons.practice'});
route('menu_ledger.js: daily drill workspace', 'ledger.lessons.drill', 'M079', {entryPoint: 'open.ledger.lessons.drill'});
route('menu_ledger.js: drill feedback view', 'ledger.lessons.feedback', 'M080', {entryPoint: 'open.ledger.lessons.feedback'});
route('menu_ledger.js: daily drill board', 'ledger.lessons.drillList', 'M117', {entryPoint: 'board'});
route('menu_ledger.js: Exam area choices', 'ledger.exams.areas', 'M196', {entryPoint: 'open.ledger.exams.areas'});
route('menu_ledger.js: Exam question', 'ledger.exams.practice', 'M197', {entryPoint: 'open.ledger.exams.practice'});
route('menu_ledger.js: Exam feedback', 'ledger.exams.feedback', 'M198', {entryPoint: 'open.ledger.exams.feedback'});

route('menu_activity_dojo.js: mounted dummy and sparring workspace', 'dojo.practice', 'M086 M089');
for (const [id, phase, gesture, outcome] of [
  ['M087', 'Learn', 'dojo.firstAbility', 'Choose a starter ability and open the first SQL lesson.'],
  ['M088', 'Your turn', 'dojo.firstAbilityQuery', 'Run the starter SQL query and continue from the completed ability lesson.'],
]) resolved[id] = {kind: 'scene', source: 'game.js: openDummyQuiz, drawQ and drawIntro', geometry: 'required',
  nativePanel: {id: 'enc', phase, phaseSelector: '.q-steps .on', interactive: true}, gesture, outcome};
resolved.M092 = {kind: 'scene', source: 'game.js: renderCombatUI Selected opponent; scene_combat.js live plate',
  gesture: 'combat.selectTarget', outcome: 'select a reachable creature before choosing a combat action'};
route('menu_activity_dojo.js: entry and bracket states', 'dojo.tournament', 'M090 M091', {entryPoint: 'bracket'});
route('menu_activity_combat.js: live query workspace', 'combat', 'M093');
route('menu_activity_combat.js: combat help surface', 'combat.help', 'M094');
route('game.js: registeredFightWorkspace table browser', 'combat', 'M095',
  {entryPoint: 'combat.query', workspaceEvidence: 'battle-tables'});
route('menu_activity_combat.js: answer review', 'combat.answer', 'M096');
route('game.js: combat.confirmAnswer returns to the shown answer', 'combat', 'M097',
  {entryPoint: 'combat.query', workspaceEvidence: 'shown-answer', commands: [
    {pageId: 'combat.answer', actionId: 'combat.confirmAnswer', command: 'combat.confirmAnswer'},
  ]});
route('menu_activity_combat.js: combat result and action detail', 'combat.details', 'M098 M099');
route('menu_activity_loot.js: loot container', 'loot', 'M100');
route('menu_activity_loot.js: inspect loot item', 'loot.item', 'M101', {entryPoint: 'loot.inspect'});
route('menu_activity_loot.js: locked container', 'loot.lock', 'M102');
route('menu_activity_dungeon.js: opened chest reward', 'dungeon.reward', 'M103');
route('menu_activity_boats.js: seller before and after charter', 'boats.seller', 'M133 M134', {entryPoint: 'boatseller'});
route('menu_activity_fishing.js: catch records', 'fishing.records', 'M140', {entryPoint: 'fishing.records'});
route('menu_activity_fishing.js: fishing cast and live hook', 'fishing.cast', 'M143 M144');
route('menu_activity_fishing.js: land a hooked catch in the SQL workbench', 'fishing.landing', 'M145', {entryPoint: 'fishing.hooked'});
route('menu_activity_games.js: poker rules', 'games.poker.rules', 'M187');
route('menu_activity_games.js: live poker table', 'games.poker', 'M188');
route('menu_activity_games.js: hand history', 'games.poker.history', 'M189');
route('menu_activity_games.js: Capital Open tournament', 'games.tournament', 'M190');
route('menu_activity_games.js: wheel study and bet choices', 'games.wheel.analysis', 'M191 M192');
route('menu_activity_games.js: blackjack buy-in and live hand', 'games.blackjack', 'M193 M195');
route('menu_activity_games.js: live counting workspace', 'games.blackjack.count', 'M194');

route('menu_shop.js: bank service', 'services.bank', 'M111', {entryPoint: 'banker'});
route('menu_shop.js: travelling merchant', 'shop.travel', 'M114', {entryPoint: 'peddler'});
route('menu_shop.js: stable keeper', 'services.stable', 'M115', {entryPoint: 'stablekeep'});
route('menu_shop.js: household resident trade', 'shop.resident', 'M124', {entryPoint: 'resident-trade'});
route('menu_profession.js: crafting bench', 'profession.workbench', 'M127', {entryPoint: 'bench'});
route('menu_profession.js: selected crafting materials', 'profession.materials', 'M128', {entryPoint: 'bench-materials'});
route('menu_profession.js: enchantment choice', 'profession.enchant', 'M129', {entryPoint: 'bench-enchantment'});
route('menu_profession.js: quoted enchantment preview', 'profession.enchant.preview', 'M130', {entryPoint: 'bench-enchantment-preview'});
route('menu_profession.js: work order directory', 'profession.orders', 'M131', {entryPoint: 'order-desk'});
route('menu_profession.js: scroll and spell page stock', 'profession.scrolls', 'M132', {entryPoint: 'spell-pages'});
route('game.js: authored Reid oats lesson', 'dialogue.story', 'M149');
route('menu_shop.js: field guide vendor', 'field.shop', 'M150', {entryPoint: 'farmbookseller'});
route('menu_farm.js: individual teaching bed', 'field.teaching', 'M152', {entryPoint: 'farmnursery'});
route('game.js: guide covers open the species directory in the mounted kit', 'bag.guides', 'M156 M158 M159');
route('game.js: guide directories open the selected species record', 'bag.guide.entry', 'M153 M157 M160');
route('menu_shop.js: live field encounter after using the wild oats contact', 'field.harvest', 'M154');
route('menu_farm.js: wild animal contact exposes the taming skill gate', 'field.taming', 'M155');
route('menu_farm.js: field reports', 'field.reports', 'M161', {entryPoint: 'farm-reports'});
route('menu_farm.js: household farm', 'farm', 'M162', {entryPoint: 'farm-home'});
route('menu_farm.js: active plot operations', 'farm.plot', 'M163 M164 M165', {entryPoint: 'farmplot'});
route('menu_farm.js: household workers', 'farm.workers', 'M166', {entryPoint: 'farm-workers'});
route('menu_farm.js: farm chest', 'farm.storage', 'M167', {entryPoint: 'farm-storage'});
route('menu_farm.js: farm stable', 'farm.stable', 'M168', {entryPoint: 'estatestall'});
route('menu_farm.js: mounted animal cargo', 'farm.cargo', 'M169', {entryPoint: 'farm-cargo'});
route('farm_screen.js: animal Name action; menu_farm.js and menu_shop.js: native form', 'profession.form', 'M170', {
  entryPoint: 'profession-native-form', callerPageId: 'farm.animal', commands: [
    {pageId: 'farm.animal', actionId: 'farm-command', command: 'farm-command', targetId: 'name'},
    {pageId: 'profession.form', actionId: 'form-save', command: 'form-save'},
  ]
});
route('menu_farm.js: animal release action', 'farm.animal', 'M171', {entryPoint: 'estateanimal'});
route('menu_market.js: market stand price editor', 'market.services.stand', 'M172', {entryPoint: 'farmmarket-stand'});
route('menu_farm.js: select food from eligible taming feed', 'field.taming', 'M173', {entryPoint: 'farmwild'});
route('menu_shop.js: live taming SQL after offering food', 'profession.activity', 'M174');

route('game.js: firstDayTalk and registered guide speech', 'dialogue.story', 'M014 M015 M016 M017 M018 M019');
route('game.js: openRegisteredRetraining sets skills mode', 'character', 'M040', {section: 'skills'});
route('game.js: registeredLedgerRecord renders concept history and filters', 'ledger.lessons.history', 'M062');
route('menu_ledger.js: common Sandbox table browser', 'ledger.sandbox.tables', 'M066');
route('game.js: registered profession catalog, circles and mounted classroom SQL', 'profession.curriculum', 'M071', {entryPoint: 'curriculum'});
route('game.js: registered profession circle provider', 'profession.curriculum.circle', 'M072', {entryPoint: 'curriculum.circle'});
route('game.js: registered classroom SQL workspace', 'profession.curriculum.query', 'M073', {entryPoint: 'curriculum.task'});
route('game.js: presentNursery opens registered practice service', 'field.teaching', 'M151', {entryPoint: 'farmnursery'});
route('game.js: estate.manage abandon prepares confirmation before command', 'estate.manage', 'M180', {entryPoint: 'manage-home'});

// The provisional checks still exercise the specific continuation and failure paths in their fixtures.
route('menu_ledger.js: household mastery and introductory progression', 'ledger.progress', 'P01', {section: 'progress'});
route('menu_activity_loot.js: reward and overflow, with encounter return', 'loot', 'P03');
route('menu_activity_dojo.js: tournament entry and bracket updates', 'dojo.tournament', 'P04');
route('menu_market.js: mixed stallkeeper purchase and sale', 'shop.stallkeeper', 'P06', {entryPoint: 'stallkeep'});
route('menu_market.js: independent stand listing, service and settlement counters', 'market.services.stand', 'P07');

module.exports = resolved;
