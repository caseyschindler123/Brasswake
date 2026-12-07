const { PROFILES, SCENES } = require('./scope-policy');

const checks = {
  world: ['tallyport', 'interior'],
  combat: ['fight'],
  inventory: ['bag'],
  sql: ['dojo'],
  audio: ['fight'],
};
const groups = [
  [/^game\/src\/(?:art(?:architecture|landscape|cartography)\.js|scene_(?:town_windows|roof_weather|landscape|tallyport_view)\.js)$|^game\/art\/(?:architecture|landscape|cartography)\//, ['world'], false],
  [/^game\/src\/art[^/]*(?:furnitur|interior|house)[^/]*\.js$/, ['world'], false],
  [/^game\/src\/(?:scene_(?:regional_interiors|regional_forms|regional_towns|tallyport_[^/]*|household[^/]*|estates|world)|[^/]*(?:interior|furnitur|housing|buildings|building_|town|estate|world|navigation|dungeon|movement)[^/]*)\.js$|^game\/art\/[^/]*(?:interior|furnitur|house|town)[^/]*\//, ['world'], true],
  [/^game\/src\/(?:audio|music|effects)\.js$|^game\/art\/(?:mu|fx)\//, ['audio'], false],
  [/^game\/src\/(?:engine|advanced_sql|query_feedback|sqled|learning)\.js$/, ['sql'], true],
  [/^game\/src\/[^/]*(?:combat|battle|creature_attack|techniques|backstab)[^/]*\.js$/, ['combat'], true],
  [/^game\/src\/[^/]*(?:equipment|skill|mount|farm|progression|character)[^/]*\.js$/, ['inventory'], true],
];
const gamePath = file => /^game\/(?:src|art)\//.test(file);
const infrastructure = file => !/\.md$/i.test(file) &&
  /^(?:\.github\/|arttools\/|game\/(?:vendor\/|build\.js$|retired-art\.js$|package(?:-lock)?\.json$|playwright\.config\.js$|src\/(?:shell\.html|service-worker\.js|offline\.js|manifest\.webmanifest)$|test\/(?:release-|rollback-|repair-validation|deployment-baseline|quick-profile|scope-policy|select-tests|verify|live|ui-suites|browser-shard|selection-transport|server\.|browser\/ui\.spec\.js)))/.test(file);

function quickProfile(files) {
  const affected = new Set();
  let saves = false;
  for (const file of files.filter(gamePath)) {
    const group = groups.find(([pattern]) => pattern.test(file));
    // Shared controllers and unmapped gameplay get only the compact cross-domain
    // checks. Their behavior may depend on data written by older releases.
    const domains = group ? group[1] : Object.keys(checks);
    for (const domain of domains) affected.add(domain);
    saves ||= !group || group[2];
  }
  const scenes = new Set([...affected].flatMap(domain => checks[domain]));
  return {
    suites: scenes.size ? ['canary', 'scenes'] : ['canary'],
    scenes: SCENES.filter(scene => scenes.has(scene)),
    coreGroups: ['assets', 'build', ...Object.keys(checks).filter(domain => affected.has(domain)).map(domain => 'quick-' + domain),
      ...(saves ? ['quick-saves'] : [])],
    profiles: PROFILES.slice(),
    sceneProfiles: PROFILES.slice(),
  };
}

module.exports = { infrastructure, quickProfile };
