# Local menu evidence

Set BW_DIST to a verified local package and run from game with the installed Playwright. Use fresh output directories and the full SHA from release.json.

## Existing journeys

The routes mode records registered pages and sections rendered during existing tests. It preserves the fixture, project, actual viewport and test outcome. These sightings do not credit historical IDs.

```
$env:BRASSWAKE_LOCAL_BROWSER_TRACE = 'off'
$env:BW_MENU_OBSERVE = 'routes'
$env:BW_UI_SUITES = '["venues","equipment","landscape-ui"]'
npx --no-install playwright test --project phone-chromium --workers 1 --grep 'open teaching approach|Compact character views|item weights appear' --output test-results-menu-actors-player

$env:BW_UI_SUITES = '["journeys","world-buildings"]'
npx --no-install playwright test --project phone-chromium --workers 1 --grep 'market services keep supplies|an unfenced blueprint preview' --output test-results-menu-market-housing
```

Record geometry in a separate replay. Choose 320x640, 390x720, 640x320, 844x390 or 1280x800 and phone-chromium, phone-webkit or desktop-chromium. Some existing journeys explicitly resize, so each measurement records the actual viewport.

```
$env:BW_MENU_OBSERVE = 'geometry'
$env:BW_MENU_OBSERVE_SIZE = '390x720'
npx --no-install playwright test --project phone-chromium --workers 1 --grep 'market services keep supplies|an unfenced blueprint preview' --output test-results-menu-geometry-390
Remove-Item Env:BW_MENU_OBSERVE, Env:BW_MENU_OBSERVE_SIZE
```

## Named matrix

Named fixtures assert a specific historical state and its return path. Select cases, viewports and projects with --grep and --project.

```
$env:BW_MENU_GALLERY_MATRIX = '1'
$env:BW_UI_SUITES = '["dev-mode"]'
npx --no-install playwright test --project phone-chromium --workers 1 --grep 'menu matrix' --output test-results-menu-matrix
node test/menu-gallery-register.js PACKAGE_SHA test-results-menu-matrix test-results-menu-actors-player test-results-menu-market-housing test-results-menu-geometry-390
Remove-Item Env:BW_MENU_GALLERY_MATRIX
```

Existing journeys add compact JSON only. The named matrix adds one review capture per completed fixture. Keep existing failures and attachments. Release defaults and normal discovery are unchanged. The observer covers local documents in the default test context. Hosted runs, separately created contexts, actions between rendered frames and physical devices need separate evidence. Geometry records the rendered box. Visual approval and unvisited variants remain open.
## Fixture modules

The opt-in driver imports all five lane modules. Each module exports a synchronous register function. Use addCase for a single proof or addGroup to reuse one real boot for multiple states. Registration applies each group at all five sizes.

```js
function register({addGroup, captureMenu, inspectMenu, writeObservation}) {
  addGroup({
    cases: [{id: 'M001'}, {id: 'M002'}],
    async run({page, info, cases}) {
      // Exercise the actual fixture. For each captured state use its own case
      // identity as the fifth argument of captureMenu.
      // Then write its audited observation with that same id and variant.
    }
  });
}
module.exports = {register};
```

The run argument also supplies width and height, plus the first id and variant. A successful group must write exactly one observation per registered key. The writers store menu-gallery-observation.json in the key's subdirectory. Do not resize again inside a matrix fixture. For no-menu gestures use writeSceneObservation with the actual Page or Frame. For startup cases use writeStartupObservation with real entry/caller/after entries and a result of back, guarded or terminal-entry. Assert any terminal actor identity and applicable focus in the fixture. M001, M002, M006 and M007 also require the verified state recorded as observation.state.

All lane modules are required. Complete discovery rejects any unregistered ID or named variant. During local development, BW_MENU_GALLERY_PARTIAL=1 reports missing keys by lane and discovers the fixtures that are registered. It still requires all lane modules and rejects duplicates and unexpected keys.

Run node test/menu-gallery-register.js --plan for exact keys, owner lanes and live route mappings. Original case names and the actor list are in the 2026-12-15 UI routes document at 70ae04f4. An unmapped case needs a verified live mapping before its evidence can receive credit.


Dungeon exit provenance follows the player actions verified against d2798d41. M106 records the physical outward stair, clearing the dungeon run and returning to the saved surface entry. P05.protectedExit records movement toward that stair with the live dungeon map open. It requires the same modal instance, position, floor and unchanged saved dungeon before returning from the map. The test-only dungeon.exit launcher remains in playability, and the isolated DungeonPlay test verifies that a blocked Leave command is unavailable and cannot run. Those checks carry no player-launcher credit.
