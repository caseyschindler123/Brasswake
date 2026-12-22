const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { sourceTree, imports } = require('./impact-graph');

const browser = 'game/test/browser/';
const runtimePath = /^game\/src\/[^/]+\.(?:js|html|css)$/;
const fixturePath = /^game\/test\/browser\/[\w.-]+\.js$/;
const sha = /^[a-f0-9]{40}$/;

// These case fragments identify the existing player journeys used to exercise
// shared behavior. The release selector still owns full verification.
const journeys = [
  {
    name: 'Roof climate and rendered town actors',
    source: /^scene_(?:roof_weather|household_diagonal|regional_diagonal|town_windows|environment|world)\.js$/,
    change: /\b(?:snow|wet|roof|climate|headX|topY|rendered|weather)\b/i,
    cases: [
      ['household-diagonal', 'estate roofs follow parcel climate and match the site preview'],
      ['living-world', 'names follow rendered heads and town boundaries update location'],
    ],
  },
  {
    name: 'Seasonal fishing supply and shore access',
    source: /^(game|fishing_(?:supply|cast|seasons|ice)|scene_water_locomotion)\.js$/,
    change: /\b(?:FishingSupply|seasonalFishing|fishLeft|spendFishingCast|fishingSupply|FishingCast|fishingInspectableAt|casts left here|fishingAuger)\b/,
    cases: [
      ['playability', 'fishing, dungeon keys and chest, and dojo practice remain playable'],
      ['riverboat-fishing', 'shore fishing hints stay visible through a blocked range crossing'],
      ['farm', 'catch the right fish and tame land, perched and swimming companions'],
    ],
  },
  {
    name: 'Combat credit, pursuit and progression across saves',
    source: /^(game|character_levels|progression(?:_reset)?|live_combat|combat_controller|scene_combat|dungeon_play)\.js$/,
    change: /\b(?:creditCombatHit|combatLife|combatLives|usefulDamage|CharacterLevels|LiveCombat|combatPursuit|combatXP|huntAdvice)\b/,
    cases: [
      ['dungeons', 'the same dungeon life preserves useful HP through reload'],
      ['skill-system', 'movement pauses during boss SQL and resumes with live pursuit'],
      ['cartography', 'free hunt advice previews an equipped weapon and marks a real camp'],
      ['level-progression', 'a gated item and an intact scroll retain unique ownership'],
    ],
  },
  {
    name: 'Harbor obstacles and skiff departure',
    source: /^(scene_b|scene_world|scene_personal_boats|scene_water_locomotion|boat_routes|scene_tallyport_architecture|tallyport_plan)\.js$/,
    change: /\b(?:buoy|boatObstacles|harbourHullWater|BoatRoutes|personalboat|skiff|harbour|harbor)\b/i,
    cases: [
      ['world-travel', 'coastal skiffs keep separate berths, exact cargo and one weight preference'],
      ['world-buildings', 'Tallyport harbor cargo blocks the player and leaves room to walk around'],
    ],
  },
  {
    name: 'Seasonal surface travel and interaction',
    source: /^(scene_(?:b|caves|seasonal_surface|environment|landscape|world)|world_(?:weather|calendar|transitions)|game)\.js$/,
    change: /\b(?:SeasonalSurface|WorldCalendar|campfire|fixedFire|winterFooting|caveTravel|saddle|creatureNameplates)\b/,
    cases: [
      ['world-travel', 'cave travel preserves the surface save and rolls back a rejected crossing'],
      ['world-travel', 'a traveler can approach and use a fixed fire'],
      ['landscape-ui', 'creature nameplates stay selectable and players cross occupied actor cells'],
    ],
  },
  {
    name: 'Roulette table layout',
    source: /^menu_roulette\.css$/,
    change: /./,
    cases: [['settlements','a street sign identifies its games and a player walks to each table']],
  },
  {
    name: 'Shared SQL editor input and corrections',
    source: /^(menu_sql_workbench|menu_input|sqled)\.js$/,
    change: /./,
    cases: [
      ['query-feedback','played battle with sorting correction'],
      ['query-feedback','played battle with partial correction'],
      ['query-feedback','played battle with extra correction'],
      ['query-feedback','long queries expand safely and the second syntax failure spends a turn'],
      ['query-feedback','registered combat replays WebKit SQL taps at 320px without duplicate edits'],
    ],
  },
  {
    name: 'Merchant stock and sale',
    source: /^(game|inventory_presentation|style)\./,
    change: /\b(?:merchantProduct|merchantRows|shopreview|shopbuycommit|saleChoices|sellcommon|sellpick|merchant-product)\b/i,
    cases: [
      ['equipment', 'market gear inspection returns to stock'],
      ['world-travel', 'Grand Market specialists sell'],
      ['learning-boundaries', 'selling requires a nearby vendor'],
    ],
  },
  {
    name: 'Bank and storage',
    source: /^(game|inventory_presentation|style)\./,
    change: /\b(?:bankSheet|currentBank|bankMoney|transferBankGold|bankgold|bankmode|bdep|bwd)\b/,
    cases: [
      ['learning-boundaries', 'guided Deposit all keeps the bank open'],
      ['playability', 'loot can be banked'],
    ],
  },
  {
    name: 'Equipment report and bag',
    source: /^(game|equipment_screen|equipment_view|inventory_presentation|style|shell)\./,
    change: /\b(?:GearScreen|gear-detail|bag-worn|data-gear-slot|insFee|gearWeight|itemWeight|paperdoll)\b/i,
    cases: [
      ['equipment', 'equipment details compare the worn build'],
      ['equipment', 'item weights appear before equipping'],
      ['riverboat-fishing', 'rod occupies the normal weapon slot'],
    ],
  },
  {
    name: 'Full-screen SQL editor and Ledger',
    hosted: ['arrival'],
    source: /^(game|sql_presentation|learning_history|style|shell)\./,
    change: /\b(?:sandbox-header|sandbox-actions|sandboxatlas|sandboxTables|sqlCatalogRows|conedit|sandboxhelp)\b/i,
    cases: [
      ['ui.spec', 'a player can create, query, navigate, export, import, and reload'],
      ['landscape-ui', 'exploration menus fit the action rail'],
    ],
  },
  {
    name: 'Shared battle and practice SQL workspace',
    source: /^(game\.js|style\.css)$/,
    change: /\b(?:mountQueryWorkspace|kbHTML|kbDraw|queryInstructions|battle-workspace|battle-query-(?:controls|editor|keys|reference|run|submit|symbols)|query-instructions|practice-sql|native-keyboard)\b/,
    cases: [
      ['hosted-practice', 'hosted practice shares a readable SQL workspace across phone rotation'],
      ['landscape-ui', 'battle symbol shortcuts sit beside the centered keyboard and toggle symbols'],
    ],
  },
  {
    name: 'Public roads and ferry approaches',
    source: /^(geography|scene_b|scene_towns|scene_world|world_atlas)\.js$/,
    change: /\b(?:roadLinks|worldRoad|townArrival|townBridges|countryBridges|lakefront|splitWeirCrossings)\b|\b(?:const\s+ferries|(?:atlas|WorldAtlas|Geography)\.ferries)\b/,
    cases: [
      ['world-buildings', 'surface roads join the mainland towns and connect each island town to its ferry piers'],
      ['world-travel', 'all four ferry routes sail both ways for free and chart their actual sea lanes'],
    ],
  },
  {
    name: 'Measured surface dungeon entrances',
    source: /^(dungeon_surface_entrances|scene_b|scene_dungeon|world_atlas)\.js$/,
    change: /\b(?:DungeonSurfaceEntrances|fitSurfaceEntrances|surfaceEntranceApproach|crossDungeonDoor|surfaceEntrances|dungeonReturn|dungeon:[1-8])\b|\bsill\s*:/,
    cases: [
      ['dungeons', 'dungeon exteriors have full landforms or buildings and usable centered doorways in all eight regions'],
    ],
  },
  {
    name: 'Map and objective tracking',
    hosted: ['arrival', 'battle'],
    source: /^(game|cartography(?:_screen)?|scene_cartography|task_tracking|navigation|style|shell)\./,
    change: /\b(?:tracked-task|cmapregion|cmap-region|trackedObjectives|renderTrackedHud|guideArrow|cmaptravel)\b/,
    cases: [
      ['cartography', 'personal map puts Town, Region and World'],
      ['cartography', 'Ledger selection updates the play objective'],
      ['world-travel', 'regional town travel and a home pad save arrivals'],
    ],
  },
  {
    name: 'Automatic first-day conversations',
    hosted: ['arrival'],
    source: /^(game|first_day|prologue|scene_b)\./,
    change: /\b(?:presentGuideConversation|guidePresentation|guideAcknowledgment|firstDayTalk|firstDayApproach|legacytraining|firstdayadvance)\b/,
    cases: [
      ['first-day-migration', 'a previously issued weapon in the bank'],
      ['journeys', 'without skipping · thief'],
      ['first-day', 'guided starter guardian stays within'],
      ['reid-lessons', 'a fresh arrival can gather Reid’s wild oats'],
      ['living-world', 'the active guide stays tappable when a town resident overlaps her'],
    ],
  },
  {
    name: 'Guided gull victories, Tamsin and saved receipts',
    source: /^(first_day|game|scene_b|scene_world)\.js$/,
    change: /\b(?:FirstDay\.(?:gull|victory)|guidedGull|starterGulls|firstDayApproach)\b/,
    fixture: 'guided-gulls.js',
    cases: [
      ...['warrior','thief','mage','crafter'].map(path => ['journeys',
        'a new player meets Tamsin, learns SQL and completes the guided day without skipping · ' + path]),
      ['first-day-migration', 'first-day receipts · an earned third gull remains ready after reload and only a confirmed old-weapon sale advances'],
    ],
  },
  {
    name: 'Tallyport parcels and paid legacy deed placement',
    source: /^(game|scene_b|scene_estates|scene_tallyport_layout|scene_world|tallyport_plan)\.js$/,
    change: /\b(?:function\s+homeFits|Scene\.homeFits|houseGround|estateReserveFoundation|gradeTownParcel|TallyportPlan\.buildings|placedeed|placego)\b|^[-+]\s*parcel\(/,
    cases: [
      ['world-buildings', 'a paid legacy deed places one home with no second debit and survives reload'],
    ],
  },
  {
    name: 'World nameplates and contact selection',
    source: /^(game|scene_b|style)\./,
    change: /\b(?:showNpcLabel|labelTargets|chooseTaskContact|npc-nameplates?|combat-nameplates?)\b/,
    cases: [
      ['living-world', 'the active guide body stays tappable beside a sign'],
      ['living-world', 'the active guide stays tappable when a town resident overlaps her'],
      ['npc-appearance', 'NPC names stay anchored and a tap selects the speaker and reveals the job'],
      ['landscape-ui', 'creature nameplates stay selectable'],
    ],
  },
  {
    name: 'Fishing hook and bite feedback',
    hosted: ['audio'],
    source: /^(game|fishing_cast|fishing_view|audio)\./,
    change: /\b(?:SWEEP|HOOK(?:_WINDOW)?|fishBite|fishCatch|fishEmpty|castWorldVisible)\b/,
    cases: [
      ['riverboat-fishing', 'an anchored hull can fish ordinary water'],
      ['first-day', 'guided fishing keeps every cast'],
      ['sound', 'timed fishing stays quiet', 'fishing outcomes and walked room crossings'],
    ],
  },
  {
    name: 'Tilling and planting',
    source: /^(game|farm|farm_field|farm_screen|scene_estates)\./,
    change: /\b(?:FarmField\.hasTool|estateplot|Select.+seed|Farm\.sow|claimPlot|plantMode)\b/,
    cases: [
      ['farm', 'fund an owned house, harvest oats'],
      ['world-buildings', 'an estate blueprint builds once'],
    ],
  },
  {
    name: 'Character development',
    source: /^(game|development_presentation|style)\./,
    change: /\b(?:pointDraftControls|point-budget|firstPointInvested|stagepoints|progressdetail|skilltab)\b/,
    cases: [
      ['level-progression', 'first earned level guides point investment'],
      ['skill-system', 'invest points, fish for XP'],
    ],
  },
  {
    name: 'Profession outcomes and SQL',
    source: /^(game|profession_work|profession_learning)\./,
    change: /\b(?:runSharedForge|drawForgeOutcome|ProfessionWork\.resolve)\b/,
    cases: [['profession-curriculum', 'a correct workbench query can fail the craft']],
  },
  {
    name: 'Live card room and separate SQL practice',
    source: /^(game|casino|practice_scenarios)\./,
    change: /\b(?:commitBlackjack|Blackjack|Card counting practice|Roulette)\b/,
    cases: [
      ['playability', 'blackjack grades the count query without reading the shoe'],
      ['settlements', 'a street sign identifies its games'],
    ],
  },
  {
    name: 'Rival conversation and combat actions',
    hosted: ['battle'],
    source: /^(game|combat_controller|scene_combat|style)\./,
    change: /\b(?:rivalprizes|fprize|speech-theft|activePursuit|Steal from)\b/,
    cases: [['playability', 'combat errors remain readable']],
  },
];

function git(cwd, args) {
  return execFileSync('git', args, {
    cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024,
  });
}
function grep(cwd, ...args) {
  try {
    return git(cwd, ['grep', '--no-color', ...args]);
  } catch (error) {
    if (error.status === 1 && !String(error.stderr).trim()) return '';
    throw error;
  }
}

function changedLines(patch) {
  const boundaries = new Map();
  let file;
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ')) {
      file = /^diff --git a\/(game\/src\/[\w.-]+) b\//.exec(line)?.[1];
      if (file) boundaries.set(file, []);
    } else if (file && /^(?:[+-](?![+-])|@@)/.test(line)) {
      boundaries.get(file).push(line);
    }
  }
  return boundaries;
}

function actions(cwd, revision) {
  const output = grep(cwd, '-E', '-o', '-e', "data-a=[\"'][A-Za-z][A-Za-z0-9-]*[\"']", revision, '--', 'game/src');
  const source = new Map();
  for (const [, file, action] of output.matchAll(/^[^:]+:(game\/src\/[^:\n]+):data-a=["']([a-z][\w-]*)["']/gim)) {
    if (!source.has(file)) source.set(file, new Set());
    source.get(file).add(action);
  }
  return source;
}

function selectorConsumers(cwd, revision, removed) {
  if (!removed.size) return [];
  const output = grep(cwd, '-n', '-F', '-e', '[data-a', revision, '--', browser);
  const grouped = new Map();
  for (const line of output.split('\n')) {
    const match = /^[a-f0-9]+:(game\/test\/browser\/[\w.-]+\.js):\d+:(.*)$/.exec(line);
    if (!match) continue;
    const [, file, source] = match;
    const controls = [...source.matchAll(/\[data-a\s*=\s*["']?([a-z][\w-]*)/gi)]
      .map(item => item[1]).filter(action => removed.has(action));
    if (!controls.length) continue;
    const existing = grouped.get(file) || new Set();
    controls.forEach(action => existing.add(action));
    grouped.set(file, existing);
  }
  return [...grouped].map(([file, controls]) => ({ file, controls: [...controls].sort() }));
}

function browserReferences(cwd, revision) {
  const tree = sourceTree(revision, cwd);
  const testFiles = new Set();
  const callers = new Map();
  const unresolved = [];
  for (const [file, source] of tree.code) {
    if (!fixturePath.test(file)) continue;
    if (/\b(?:test|journey)(?:\.(?:only|skip|fixme))?\s*\(\s*['"\x60]/.test(source)) testFiles.add(file);
    try {
      for (const target of imports(file, source, tree.paths)) {
        if (!fixturePath.test(target)) continue;
        if (!callers.has(target)) callers.set(target, new Set());
        callers.get(target).add(file);
      }
    } catch (error) {
      // The scope selector retains the full gate on unresolved registrations.
      unresolved.push({ file, reason: error.message });
    }
  }
  return { testFiles, callers, unresolved };
}

function coveringFiles(file, references, files) {
  const affected = new Set([file]);
  const testFiles = new Set();
  for (const name of affected) {
    for (const { testFiles: roots, callers } of references) {
      if (roots.has(name) && files.has(name)) testFiles.add(name);
      for (const caller of callers.get(name) || []) affected.add(caller);
    }
  }
  return [...testFiles].sort();
}

const liveSpec = browser + 'live.spec.js';
const hostedByFixture = new Map([
  [browser + 'intro-helper.js', ['arrival']],
  [browser + 'battle-release.js', ['battle']],
  [browser + 'audio-release.js', ['audio']],
  [browser + 'offline-flow.js', ['offline']],
]);
const allHosted = ['arrival', 'audio', 'battle', 'offline'];

function auditRange(base, revision, cwd = process.cwd()) {
  if (![base, revision].every(value => sha.test(value || ''))) throw Error('The journey audit requires exact Git commit SHAs.');
  cwd = git(cwd, ['rev-parse', '--show-toplevel']).trim();
  const revisionFiles = git(cwd, ['ls-tree', '-r', '--name-only', revision, '--', browser]).split('\n');
  const files = new Set(revisionFiles.filter(file => fixturePath.test(file)));
  const changed = git(cwd, ['diff', '--name-only', '--no-renames', '-z', base, revision, '--']).split('\0').filter(Boolean);
  const runtime = changed.filter(file => runtimePath.test(file));
  const hosted = new Set();
  const candidateActions = runtime.length ? actions(cwd, revision) : new Map();
  const baseActions = runtime.length ? actions(cwd, base) : new Map();
  const removed = new Set(runtime.flatMap(file => [...baseActions.get(file) || []]
    .filter(action => !candidateActions.get(file)?.has(action))));
  const priorControls = selectorConsumers(cwd, base, removed);
  const changedFixtures = changed.filter(file => fixturePath.test(file));
  const references = (priorControls.length || changedFixtures.length)
    ? [browserReferences(cwd, base), browserReferences(cwd, revision)] : [];
  const reviewFixture = file => {
    const covering = coveringFiles(file, references, files);
    const suites = hostedByFixture.get(file) || (covering.includes(liveSpec) ? allHosted : []);
    suites.forEach(suite => hosted.add(suite));
    // A test body can be exercised directly. For a helper, use a caller with cases.
    const native = covering.filter(item => item !== liveSpec);
    return native;
  };
  const controls = priorControls.map(item => ({ ...item, casesIn: reviewFixture(item.file) }));
  const fixtures = changedFixtures.map(file => ({ file, casesIn: reviewFixture(file) }));
  const changes = runtime.length
    ? changedLines(git(cwd, ['diff', '--no-color', '--no-ext-diff', '--no-renames', '--unified=0', base, revision, '--', ...runtime]))
    : new Map();
  const assigned = new Set();
  const families = [];
  for (const family of journeys) {
    const source = runtime.filter(file => family.source.test(path.posix.basename(file))
      && (changes.get(file) || []).some(line => family.change.test(line)));
    if (family.fixture && changedFixtures.includes(browser + family.fixture)) source.push(browser + family.fixture);
    if (!source.length) continue;
    source.forEach(file => assigned.add(file));
    for (const suite of family.hosted || []) hosted.add(suite);
    const cases = family.cases.map(([stem, ...titles]) => ({ file: browser + stem + '.js', titles }));
    families.push({ name: family.name, source, cases });
  }
  const hostedSuites = hosted.size ? ['smoke', ...[...hosted].sort()] : [];
  const unresolvedFixtures = references.at(-1)?.unresolved ?? [];
  return { base, revision, families, controls, fixtures, hostedSuites, unresolvedFixtures,
    unclassifiedRuntime: runtime.filter(file => !assigned.has(file)) };
}

function validateJourneyTitles(inventory) {
  for (const [profile, tests] of Object.entries(inventory)) {
    for (const family of journeys) for (const [stem,...titles] of family.cases) {
      const cases = tests.filter(item => item.file === browser + stem + '.js' &&
        titles.some(title=>item.title.includes(title)));
      if (!cases.length) throw Error('No registered ' + profile + ' test for ' + family.name + ': ' + stem + ' · ' + titles.join(' or '));
    }
  }
}
module.exports = { auditRange, validateJourneyTitles };
