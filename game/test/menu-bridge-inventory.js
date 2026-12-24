'use strict';

const {createHash} = require('node:crypto');
const legacy = require('./menu-legacy-inventory');
const {scanSources} = require('./menu-conformance');

// Integration 0fe2da36. Each bridge marker binds one exact trimmed line.
// The source file and single occurrence are part of the match.
const groups = [
  ["game/src/game.js", "Placement preview uses the scene surface", [
    ["469348e055aa2cac5284","return preview?.available ? { surface: $('#stage'), identity: preview.identity } : null;"],
  ]],
  ["game/src/game.js", "Legacy surface detection, dismissal and dispatch", [
    ["b4e86a969ae670638418","closeSheet();","closeSay();\nreturn visit.resume();"],
  ]],
  ["game/src/game.js", "Ledger workspace owns legacy chrome, controls and stage visibility", [
    ["86d845cd04b86b55c480","const action = button.dataset.a;"],
    ["1b0a7087538af2903fbf","const old = $('#view');"],
    ["18f69195f05d5a76051a","previous = { view: old, tab, lsub, stageHidden: $('#stage').hidden,"],
    ["917c506e0cddaa0ac589","$('#stage').hidden = true;"],
    ["7e1a64bb8a1ae231d87d","$('#stage').hidden = previous.stageHidden;"],
  ]],
  ["game/src/game.js", "Shell restores scene focus and isolates the active surface", [
    ["c67c3809218c247af22f","$('#stage').inert = false;"],
    ["ef971fcdcf6c3b07ca48","saved.action && button.dataset.a === saved.action && button.dataset.t === saved.target);"],
    ["b1bfc7cf8a048abac654","$('#stage').inert = choosingBoost || active && !liveLoot && entry.pageId !== 'estate.placement';"],
  ]],
  ["game/src/style.css", "Legacy workspace containment", [
    ["81a8f64dc406b721564a","#registered-menu .menu-ui-workspace > #view {"],
  ]],
];

const bridges = groups.flatMap(([file, reason, entries]) => entries.map(([fingerprint, excerpt, context]) =>
  ({file, reason, fingerprint, excerpt, context, count: 1, owner: 'A', retireBy: '5'})));

// Each entry locks the complete adapter and the individual lexical findings.
// A changed guard, lookup or listener invalidates every marker for that adapter.
const scopedGameBridges = [
  {
    start: "  function storyDraw() {",
    end: "  function storyReply(i) {",
    digest: '2f037a77ffd9abbb472ae4175b47103dd3d450215029c27ea40a36c9837a886c',
    markers: ['4061a89f57dfca372eab'],
    reason: "A live Story modal dispatches only Continue, a story reply and the two Ilva choices",
    companion: {
      start: "  function storyCards(cards, done, flow) {",
      end: "  function storyDraw() {",
      digest: 'f737b2f74a8103c85ee456afa898356fb9735e4f149ec4e64c328ef9763a1b20',
    },
  },
  {
    start: "  function beginSpeech(e, line, opts, automaticGuide) {",
    end: "  function dlg(e, line, opts, {note, automaticGuide} = {}) {",
    digest: 'c83ccac73ae2ab719dba72f59914c97f90f864c9a940de6785d414c2a84bea07',
    markers: ['5bbd96264341dbc72a91'],
    reason: "Dialogue preparation hides the prior native sheet before preparing speech state",
  },
  {
    start: '  function nativeQueryRun(target) {',
    end: "  // Safari's visible rectangle can change independently of the layout viewport.",
    digest: '48f3ff8dda8f4823d68cc603fd8322c93cd4f600129176b2720e550c4b4d8d99',
    markers: ['176aa938799c15addfe6'],
    reason: 'Native SQL keyboard hit testing with activation bound to encounter, fight and dojo roots',
  },
  {
    start: '  function activeSandboxView() {',
    end: '  function focusSandboxEditor() {',
    digest: 'fb830d23ee1eeed25e3f472dfcc207efb60f2614b188c2db02d8af6b6e25c039',
    markers: ['87d49e40840a905bb0fc'],
    reason: 'Sandbox workspace lookup binds the current registered page, section and activity',
  },
  {
    start: '  function mountShopQuestion(slot, record, done) {',
    end: '  function createShopMenuHost(options = {}) {',
    // An order launched at a town contact must retain contact checks outside the hall.
    digest: '10fc6f89fed61897c79cd650904d78d603ae2a601fd782016840286a2300677b',
    markers: ['7861202b9a3ff4ef31d8'],
    reason: 'Mounted shop question routes its live contact input and restores the native encounter on disposal',
    companion: {
      start: '  function shopActivityContact(vendor) {',
      end: '  function mountShopQuestion(slot, record, done) {',
      digest: 'a395ed8599f0fa32bfa339962582cb28089c15728854cad25f1df226a854adcc',
    },
  },
  {
    start: '  function saveBeforeSessionSwitch() {',
    end: "  let practicePickerMessage='';",
    digest: 'cd16f21e1478ae3d8d769d95d041535dd747a38a749fffdfb2b9a81272cfff41',
    markers: ['1301be0c399b82b0e3e1'],
    reason: 'World selection saves the outgoing actor and verifies ownership before teardown and startup retirement',
    companion: {
      start: '    function closeStart(){',
      end: '    function openStart(presentation){',
      digest: '051dff7182f1ac95ea61c4605f451849ab74df1fe8a960f70a92c1d99730fd34',
    },
  },
  {
    start: '      captureScene(source) {',
    end: '      input: {',
    digest: 'e05382b9aa3fe7a6dcce56a92e77c9b3df4b933cb5afa028ef957ee12c54eb33',
    markers: ['37951bf49f8ac0647319'],
    reason: 'Read-only scene identity and launcher focus capture for registered navigation',
  },
  {
    start: '  function finishGearDrag(event) {',
    end: "  registeredHost.addEventListener('pointermove', moveGearDrag);",
    digest: '3dc6592e599906fb7de970874a18c2b79e395bc0c75155c6372469c6c9e65d03',
    markers: ['388525b51cc8bd2b763d'],
    reason: 'Current pointer and drag surface dispatch a scoped Bag equipment operation',
  },
  {
    start: "  function closeF() {",
    end: "  function taskFor(page) {",
    digest: 'caf403d7e8ebaea254300d76126a93c6c9b10a726ad4f39babdfbdc4192d25c9',
    markers: ['deb783d0768fb70d1914'],
    reason: "Native combat scene and encounter teardown after the live fight closes",
  },
  {
    start: "  function render() {",
    end: "  function selectPracticeLedgerSection({ s }) {",
    digest: '680b91ba134164d253dd4fed949671077e9221b116c1e875ebe951e48197b733',
    markers: ['39db7906c77c3050d293'],
    reason: "Scene visibility follows the mounted Ledger activity",
  },
  {
    start: "  function closeLessonSpar(proceed, quiet = false) {",
    end: "  function beginFirstQuiz() {",
    digest: '4e154543e57990e756c381a199423225415e9d0983290d60ee122c00fc09f1f9',
    markers: ['1b548ff79d340acdb752'],
    reason: "Native spar playback teardown releases the current Dojo demonstration",
  },
  {
    start: "  function masteryNavigate(d) {",
    end: "  function registeredLedgerBoard() {",
    digest: 'e16a40feb9354afa6ebe06c1d244855a16a76098320b368563b64bc22cf79117',
    markers: ['ab46d1806b4852c48654'],
    reason: "Mounted Mastery workspace restores the chart or cell focus after redraw",
  },
  {
    start: "  function interactWithSceneEntity(entity) {",
    end: "  function registeredPlacesTownGoods(vendor) {",
    digest: '2aa6c7034b5629dc4b8bec72841c479e676e60fa10aa756af6d7f0dd41e27245',
    markers: [
      'f8ccc6708bf32c7bf6d4', 'ad91fbd3ec9216e48a1c', '0b6ccd5064008bd0eadb', '8e47d2c5b475905bf1ea',
      'da7698fc246f6537e410', '1b91062a1649787c10a3', '294bb82d2a67926883c8', 'f94e1397225e3f6a4535',
      '9a3c117fa50a73f449af', '06fcaec2486a48aca93e', '60935f24c918a83d80fa', 'd1f53069971a7e18a3c7',
      'c89b9d25da706b6e1330', '3ebae5e856e5c8107c9b', '1b823e1468701fc8e3f9', 'd0694c7d09f32bc1992a',
    ],
    reason: "Registered estate, games, Dojo, and dungeon contacts plus named native combat, floor and exit actions. Camp moved to the registered calendar.",
    companion: {
      start: "  const SH = {",
      end: "  const BRASS = '#f3c95a';",
      digest: 'a2d8d295a4fcad4c31478b70ffc3d3b70e50dc59c8c1d982a5555590465839c6',
    },
  },
  {
    start: "  function nativeOverlayOpen() {",
    end: "  const fmt = v => v === null || v === undefined ? '<span class=\"nul\">NULL</span>' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(4))) : esc(v);",
    digest: 'a4fa87a7c032b80d65bfd3caa00a69b9d631f94331a569b7ca113433f11710c5',
    markers: ["8db61f58b0faf34924fa","6e81852ff7de694ecb80","57d1fbef339a49ff3f9b"],
    reason: "Hide and clean up the active native overlay before returning to the guarded caller",
  },
  {
    start: "  function legacyVisible() {",
    end: "  function openRegisteredLegacy(caller, resume, run, onReturn) {",
    digest: '6827ef8cae87ff24ba721814797e7802ce982f930a524a7de78cdd80cd73aa16',
    markers: ["c618ca416dd6f521302f"],
    reason: "Test native visibility before restoring the matching registered caller",
  },
  {
    start: "  const nativeActionSurface = [",
    end: "  /* ---------- boot ---------- */",
    digest: 'f0a6fc6f4ef218866f0fb7448e952ef4b9ffc7ae5099c61ab0164a7e8977bd03',
    markers: ['8ae63525f2c5563d3922', '5697c7acfb2c164e8bc6', 'b6be3d4fb49edb74a223', 'b6ad329a11520deeb941', 'd9f048e4edc96ee4e425', '54ab30c5f453e3939c6d', 'e814fbb3c2844daf7821'],
    reason: "Native input adapter admits only listed active surfaces and protects the registered shell and Practice handoff",
  },
];

function scopedBridgeBody(text, {start, end, digest}) {
  const opening = '\n' + start + '\n';
  const from = text.indexOf(opening);
  if (from === -1 || text.indexOf(opening, from + 1) !== -1) return undefined;
  const to = text.indexOf('\n' + end + '\n', from + opening.length);
  if (to === -1) return undefined;
  const body = text.slice(from + 1, to);
  if (createHash('sha256').update(body).digest('hex') === digest) return body;
}

function scopedBridgeMarkers(file, text, reviewed) {
  return reviewed.flatMap(review => {
    const {markers, reason, companion} = review;
    const body = scopedBridgeBody(text, review);
    if (!body || (companion && !scopedBridgeBody(text, companion))) return [];
    const approved = scanSources(new Map([[file, body]])).filter(row => markers.includes(row.fingerprint));
    if (approved.length !== markers.length || new Set(approved.map(row => row.fingerprint)).size !== markers.length) return [];
    return approved.map(({fingerprint, context, excerpt}) =>
      ({file, fingerprint, context, excerpt, owner: 'A', count: 1, retireBy: '5', reason}));
  });
}

// Three mounted controls can navigate the Practice document directly.
// Bind the markup to both the host callback and the input arbitration that
// preserves the same mounted control across a native gesture.
const practiceHostScopes = [
  {start: '  MenuInput.attach({', end: '  const practiceRoute = PracticeBoot.route(PracticeScenarios.groups);',
    digest: 'c5fd908eeed996697d569e8c5d5a393d87a3ff48431dc343761e97ecd18454cc'},
  {start: '  function exitHostedPractice() {', end: '  function enterPractice() {',
    digest: 'fade9de1a7e01d1942e4df1f908b7501e63eb2deb25c2efb9ef3c58e5c2e524b'},
];
const practiceInputSurface = {
  start: '    function practiceSurface(target) {',
  end: '    const actionable = target => target?.closest?.(controlSelector);',
};
// The two reviewed connectors delegate to the identical guarded host callback.
const practiceInputSurfaces = [
  'bc9164fa06d1dd7cb7e0513d5ad99f9fe8a6897d51eaf62099bdc27292e42eb6',
  '02f31941a6ff9d1a9d430c5f5b6d433061b1e143215f96a46a31f946870678e6',
];
const practiceTouchScope = {
  start: '    function touchButton(ctx, button) {',
  end: '    function focusTouchLauncher(gesture, ctx) {',
  digest: '0647d07261cdc0752fd4de0b51d5f445ca70f93ac9f13af74d6089feada2c89f',
};

function practiceToolbarInventory(sources, game) {
  const file = 'game/src/shell.html';
  const shell = sources.get(file)?.replace(/\r\n/g, '\n') ?? '';
  const input = sources.get('game/src/menu_input.js')?.replace(/\r\n/g, '\n') ?? '';
  const bars = shell.match(/^  <aside id="practice-bar" aria-label="Developer mode" hidden>\n[\s\S]*?^  <\/aside>$/gm) ?? [];
  if (bars.length !== 1 || createHash('sha256').update(bars[0]).digest('hex') !==
      '93cb7c5ecb912f14eacdec42be592a10a7298d8ea5b5954ed4b1cb4b73aaa8bc') return [];
  const ids = [...shell.matchAll(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)]
    .map(match => match[1] ?? match[2] ?? match[3]);
  const buttons = ['practice-reset', 'practice-activities', 'practice-exit'];
  if (!['practice-bar', ...buttons].every(id => ids.filter(found => found === id).length === 1)) return [];
  if (!buttons.every(id => game.match(new RegExp("(['\"])#" + id + '\\1', 'g'))?.length === 1)) return [];
  const selector = "  const practiceSelector = 'button#practice-exit, button#practice-activities, button#practice-reset';";
  const signature = '  function attach({document, host, shell, activity = () => null, placement = () => null, practiceControl = () => null}) {';
  if (![selector, signature].every(line => input.split('\n').filter(candidate => candidate === line).length === 1) ||
      !practiceHostScopes.every(scope => scopedBridgeBody(game, scope)) ||
      !practiceInputSurfaces.some(digest => scopedBridgeBody(input, {...practiceInputSurface, digest})) ||
      !scopedBridgeBody(input, practiceTouchScope)) return [];
  return scanSources(new Map([[file, bars[0]]])).map(({fingerprint, excerpt}) =>
    ({file, fingerprint, excerpt, count: 1, owner: 'K', retireBy: '5', reason: 'Scoped native hosted Practice toolbar'}));
}

// Standalone checker branches still contain the exact pre-integration game.js.
// This snapshot cannot exempt a changed or partially migrated game.js.
const standaloneGame = "5f00dcd748dcd5cdedc89dd37a03469f4bfdeb384739885741afb463cba7768c";
const replaced = new Set([
  "6565ed2ada09e028f688", // Existing placement Cancel button moved onto its own line.
  "5cb340b637b7bdbf0472", // Existing placement confirmation moved onto its own line.
  "f8de750eda65ac1fe277", // closeSheet schedules handback after existing legacy cleanup
  "648c3e967aa24fcb12a8", // mastery practice keeps the legacy focus fallback
  "5470ae51f96985261bce", // encounter card schedules handback after legacy teardown
  "37f29d072bcbf0dac8b6", // legacy title invalidates registered navigation
  "47e7074fbfc0b12b8c18", // stallkeeper retains the existing shop fallback
  "8e66279b0c23f6d30d6a", // world gating checks both registered and legacy surfaces
  "df8e80b0df3e870a7d46", // premises inspection stays legacy and placement refreshes
  "4fa8326002337082d9b3", // legacy interaction hides only its own sheet
  "6b86f43b6f9ef5a7e6b2", // Dojo study uses the Ledger section through the existing dispatcher
  "4a136b8ed123641903a7", // Journal, talk and shop retain the legacy fallback
]);
const standaloneRows = [
  ["f881b6bb1c792c67c8ad",1,"el.innerHTML=`<b>${esc(title)}</b><span aria-live=\"polite\">${esc(why||co"],
  ["a2f40bff5a8adf00ff9d",1,"const closeSheet = () => { invalidateProfessionCommerce(); pointDraft=nu"],
  ["158914f8d12385ba7040",1,"then:()=>$('#view')?.querySelector('[data-a=\"masterypractice\"][data-id=\""],
  ["5e135b475b953e3119ce",1,"const closeCard = () => { $('#enc').hidden = true; $('#enc').innerHTML ="],
  ["eb25a6f1624bae42f3e1",1,"function showTitle(html, cls) { cancelEntry(); const t = $('#title'); t."],
  ["10ca952b78438ce00b97",1,"stallkeep(e) { const st = stall(); shopSheet(e, TALK.stall[e.r % 3], [.."],
  ["bbe447cffa14f3c848f3",1,"inputBlocked: () => startupPending || boatActive()&&!['walk','arrival']."],
  ["4038db3e958264de3801",1,"}, inspectService:p=>sheet(`<p class=\"eyebrow\">${esc(region(p.r).name)}<"],
  ["f3a4ddc9eaafecaa49e3",1,"(SH[e.kind] || (() => { }))(e); if(!$('#sheet').hidden){"],
  ["ccb4fdd412b7a8b40d19",1,"dojostudy() { lsub = 'grimoire'; ACT.tab({t:'ledger'}); },"],
  ["2f5417c50ff8ec255a99",1,"journal: () => { retireCombatResult();if(!F)SH.journal(); }, act: () => "],
  ["9de356f7fe7cad5bcb6a",1,"opentasks:()=>ACT.tab({t:'ledger',tasks:true}),"], // Tasks tab dispatch moved to the registered player
  ["cf05ce0e9cd6400f5378",1,"ACT.opentasks();"], // Task follow-up invokes the registered player directly
];

// Temporary exact-source replay for parallel branches before activity migration.
// a0ac05d6 removed these occurrences. Drop this replay at cutover.
const preActivityGame = "acf0f047325d7f9a03772b2feb1028663980b2124b0cc2aa8d5535462be76878";
const retiredActivityRows = [
  ["0592d6e9aa97a8618c1e",1,"takechestdye: d => { if (!staleDevice() && DP.takeDye(d.k)) closeSheet()"],
  ["4b7d2a513e2e544e5392",1,"const el=$('#enc'), result=S.wheel?.day===dayKey()&&S.wheel.last?.region"],
  ["a3df0bd900e99471b8d6",1,"const bets=[1,2,5].map(m=>`<button class=\"btn\" data-a=\"whspin\" data-m=\"$"],
  ["2220644a72cff3f8174f",1,"el.innerHTML=`<header class=\"q-head\"><button class=\"q-x\" data-a=\"housele"],
  ["2c0d44b4a8fbdb35cf5e",1,"const el = $('#enc'), g = BJ.g, T = BJ.form, live = g && !g.over, tot = "],
  ["fd63c9d388810fdc3999",1,"<div class=\"row\">${berth?`<button class=\"btn solid\" data-a=\"buycoastalsk"],
  ["51d542ac6eca0c331f33",1,"${berth?'<button class=\"btn solid\" data-a=\"reviewboatcharter\">View chart"],
  ["c1ab7f072d37494e0fd8",1,"sheet(`${charter}<ul class=\"tale\">${rows}</ul>`,{layout:'merchant',title"],
  ["0b29fbfa204270708b81",1,"sheet(`<p>Use the skiff for ${BoatCharters.limit} casts. Keep the procee"],
  ["d8bec39d95c30a2f6cac",1,"<div class=\"row\"><button class=\"btn solid\" data-a=\"startboatcharter\"${af"],
  ["3e97c8cd53c721a15cda",1,"{layout:'merchant',title:'Charter a skiff',back:MenuFrame.back('Back to "],
  ["88263af2683a3b85061e",1,"!$('#sheet [data-a=startboatcharter]')||$('#sheet').hidden)return;"],
  ["c32493aad958d8cc8fcd",1,"closeSheet();toast('Your chartered skiff is at the pier.');"],
];

// 95696a18 and the preceding registered-map integration retired these callers.
// Exact baseline replay supports the parallel owner checkout until cutover.
const prePlacesMap = "7c873391e3bfe3766a83c9b48d2922e862fc95d84e486063dc618ce04536c436";
const retiredContactRows = [
  ["b542eed3fbd35cae06aa",1,"if($('#sheet').hidden||!invite||invite.actor!==context.actor||invite.wor"],
  ["4fa8326002337082d9b3",1,"(SH[e.kind] || (() => { }))(e); if(!registeredMenus?.current()&&!$('#she"],
  ["01e7185537923eb2f7c7",1,"const body=$('#sheet-body');"],
  ["09cc4331024968855869",1,"body.insertAdjacentHTML('beforeend','<button class=\"btn quiet\" data-a=\"f"],
  ["ba60d18eae99d47be0d8",1,"body.insertAdjacentHTML('afterbegin','<button class=\"btn solid\" data-a=\""],
  ["de48fbf749696688a20d",1,"body.insertAdjacentHTML('afterbegin','<button class=\"btn solid\" data-a=\""],
  ["5f99eb7a384c393d1217",1,"if(e.kind==='bench'&&A.worlds[A.world].advancementOrders?.active[S.uid]?"],
  ["20cff194fbc2a0ddb66f",1,"if(curriculumHostKinds.has(e.kind))body.insertAdjacentHTML('beforeend','"],
  ["702a442eefb4574bccaf",1,"if(hasInspection(e))body.insertAdjacentHTML('beforeend','<button class=\""],
];
const retiredMapRows = [
  ["bf8583de4290598b7dca",1,"const attrs = `style=\"${style}\" data-a=\"cmapmark\" data-id=\"${esc(p.id)}\""],
  ["f007a41601c15535f0bf",1,"<div class=\"cmap-zoom\" role=\"group\" aria-label=\"Map zoom\"><button class="],
  ["f8ed52bbac782ca6f764",1,"data-a=\"cmapmark\" data-id=\"${esc(site.id)}\" aria-label=\"${esc(site.name)"],
  ["dba8d2e8c0b5afeb5488",1,"${waypoint?`<div class=\"row cmap-current-waypoint\"><span>Waypoint · ${es"],
  ["aec2c19eb9e1703db172",1,"return cart.waypoint ? `<div class=\"row cmap-current-waypoint\"><span>${s"],
  ["1611497a344a0db68ff6",1,"return `<button class=\"btn sm quiet cmap-waypoint-toggle\" data-a=\"${acti"],
  ["6e8985f8aedd9028ccdc",1,"const jump = C.waypointOnly(site) ? '' : `<button class=\"btn sm\" data-a="],
  ["77a5181328507ba37b30",1,"const travel = C.canTravel(cart, site, travelContext) ? `<button class=\""],
  ["787f319accb8e2d62653",1,"`<button class=\"btn sm ${id===view?'solid':'quiet'}\" data-a=\"cmapview\" d"],
  ["edf7f3cd1f8610976392",1,"sheet(`<h2>${esc(name(r))} wall chart</h2>"],
  ["c1e600c1c6adeab48a81",1,"sheet(`<h2>Grand Atlas of Brasswake</h2>${regionSelect([0,...regions], r"],
  ["bcb0c9b5c3682f18e060",2,"const view = document.getElementById('view');"],
  ["17b342d769a557762d59",1,"const mark = frame.querySelector('[data-a=cmapmark][aria-expanded=true]'"],
  ["faa90b7ca3fa1f947f51",1,"document.querySelector(e.target.dataset.mode==='atlas'?'#sheet [data-cma"],
  ["317ad1932e7fdc5bc7a1",1,"const mark = [...frame.querySelectorAll('[data-a=cmapmark]')].find(butto"],
  ["5a34b59832ff0d5e42e9",1,"const travel = mode === 'atlas' && !C.waypointOnly(site) ? `<button clas"],
  ["97ebf583b7c1af5b85e7",1,"? `<button class=\"btn sm quiet\" data-a=\"cmapregion\" data-r=\"${site.r}\" d"],
  ["0d5e92b1e0229c0b1421",1,"popover.innerHTML = `<div><b>${esc(site.name)}</b><small>${esc(siteType("],
  ["7cc3883b96766855ea1d",1,"const frame=document.querySelector('#sheet .cmap-frame');"],
  ["52eaab82b971c0d7aa00",1,"for(const mark of frame.querySelectorAll('[data-a=cmapmark]')){"],
  ["db3c6491d70dd47f8062",1,"for(const control of document.querySelectorAll('#sheet [data-a=cmapatlas"],
];
const retiredContactBridges = [
  ["3772922ec59b6a4d688d","if (command === 'town-talk') return ACT[option.a]?.(option.d ?? {});"],
  ["797ff703f88d3f72cdcf","return ACT.fishcounteroffer({ id: subject });"],
  ["e89d8de9592756d6d815","if (command === 'orderinspect') return ACT.orderinspect();"],
];

const retiredMarketBridges = [
  ["b7832a0590210400f4df","ACT.fieldsupplier();"],
  ["f5fc1aa19e9bfcfb01ca","{ id: 'shop.woodworker', label: 'Woodworker', run: () => ACT.woodworker() },"],
];

// Registered merchant and profession routes retired these legacy call sites.
const retiredMarketRows = [
  ["fad57252d8840269a9fe",1,"freeCat:()=>ACT.fieldcatkit({entry:'a11'}),"],
  ["1eed56a536774230993e",1,"`<button class=\"btn sm\" data-a=\"${g.a}\"${data}${g.off ? ' disabled' : ''"],
  ["6efba622755ab9b893f0",1,"const inspect = stock ? `<button class=\"btn sm quiet\" data-a=\"inspectgea"],
  ["465e1b9253820bfaed0d",1,"sheet(`<h2>Inspect gear</h2><div class=\"row end menu-actions\"><button cl"],
  ["d8d7a5acf88ef462397c",1,"$('[data-a=\"backgearshop\"]').focus({preventScroll:true});"],
  ["f0d0f143cdfb91f1b4c0",1,"const inspect = [...document.querySelectorAll('#sheet [data-a=\"inspectge"],
  ["dc273835c415c1d01dae",1,"(inspect || $('#sheet .sheet-x')).focus({preventScroll:true});"],
  ["3a16d39d19e0d71a2b35",1,"sheet(`${opening}<ul class=\"goods\">${goods.map(goodHTML).join('')}</ul><"],
  ["13c1ad4e15ac295e5708",1,"const withoutSell=canSell?(extra||'').replace(/<button[^>]+data-a=\"sellc"],
  ["6bb4189c0efa6ee7a7bc",1,"sheet(`${merchantTabs('buy',canSell)}${purse}"],
  ["3c6f96245f8089db5978",1,"<div class=\"row\">${withoutSell}<button class=\"btn quiet\" data-a=\"chat\">C"],
  ["8a62746d5497ae63515a",1,"sheet(ProfessionMerchantView.renderProductDetail({"],
  ["75045f5a1f463c9b8280",1,"}),{layout:'merchant',title:name,back:MenuFrame.back('Back to shop','dat"],
  ["a1c8c2834efae9a09c1b",1,"$('#sheet [data-a=shopback]').focus({preventScroll:true});"],
  ["1ef2e21815d970188aba",1,"$(`#sheet [data-a=shopreview][data-i=\"${review.index}\"]`)?.focus({preven"],
  ["145989a637acc0b8e444",1,"if(!review||review.catalog!==shopCatalog||!validShop()||$('#sheet').hidd"],
  ["af0584ac05104f674e2e",1,"return sheet('<p>'+esc(product.name)+' purchased.</p><button class=\"btn\""],
  ["c66fe4fa94ec565d47be",1,"{layout:'merchant',title:product.name,back:MenuFrame.back('Back to shop'"],
  ["2a61820a5d0928ef61e2",1,"}else ACT[product.a]?.({...product.d});"],
  ["01d2b28cd7ee8b3f0420",1,"if(shopCatalog===review.catalog&&!$('#sheet').hidden&&$('#sheet [data-a="],
  ["ddeb97d97c5e7fc8b2c5",1,"function buyHorse(){if(!liveService('stablekeep'))return toast('Walk up "],
  ["bac508a7b4ec297734cf",1,"return sheet('<h2>'+esc(row.name)+'</h2>'+(row.id==='granary'?'<p>Set as"],
  ["d78a7a3b21d2f1edcc63",1,"(state.ready?'<button class=\"btn solid\" data-a=\"orderreview\">'+(active.r"],
  ["3591bbacde1d0af06548",1,"'<button class=\"btn quiet\" data-a=\"ordercancel\">Cancel order</button>');"],
  ["290c43f525dcf1edbc46",1,"sheet('<h2>Advancement orders</h2><p>Orders pay for work completed after"],
  ["b568429710b030fe1d27",1,"<button class=\"btn sm${workSqlClass(circle,eligible)}\" data-a=\"craft\" da"],
  ["72b76263ec579c0e86c1",1,"function craftMaterialHTML(){const materials=EquipmentRules.eligibleMate"],
  ["d9739b24892792951055",1,"R.hides ? `<button class=\"btn sm quiet\" data-a=\"sellhides\"${hd ? '' : ' "],
  ["717d8e03048b3f90bca7",1,"(specialty?.woodworker ? '<button class=\"btn sm\" data-a=\"woodworker\">Woo"],
  ["772003694c5c844a5811",1,"sheet(`${merchantTabs('buy',true)}"],
  ["827fbe195b3af49fd51d",1,"${InventoryPresentation.merchantRows(items,{label:'Goods for sale'})}<bu"],
  ["f7d3f0365dffbe435c15",1,"<button type=\"button\" data-a=\"talk\" aria-pressed=\"${selected==='buy'}\">B"],
  ["ea740bdcba0b4b022382",1,"<button type=\"button\" data-a=\"sellcommon\" aria-pressed=\"${selected==='se"],
  ["600a2ee4b58320c853c0",1,"sheet(`<p class=\"merchant-detail\">${ico(item.ic)}${esc(item.meta)}</p>"],
  ["071999169f56db151e9f",1,"<div class=\"row\"><button class=\"btn solid\" data-a=\"merchantpurchase\"${S."],
  ["644b4e7944a3e73296c1",1,"{layout:'merchant',title:item.name,back:MenuFrame.back('Back to shop','d"],
  ["7ca2399b0a56c9f0c89e",1,"$('#sheet [data-id=\"'+review.id+'\"]')?.focus({preventScroll:true});"],
  ["132f9daf1581e259a817",1,"ACT[item.a]({c:item.price});"],
  ["5264dbcd78c4bb9fb08c",1,"'<button data-a=\"bankmode\" data-id=\"'+id+'\" aria-pressed=\"'+(bankSession"],
  ["42b1097d3adeaad6c80f",1,"const balance=(id,label,n)=>'<button class=\"bank-balance\" data-a=\"bankgo"],
  ["cc1de1b396618d4add11",1,"const quick=gid()==='bank'?'<button class=\"btn solid\" data-a=\"bdep\" data"],
  ["dafde0166b94b1e908bd",1,"sheet(cash+quick+'<div class=\"compact-tabs\" role=\"group\" aria-label=\"Inv"],
  ["d3b9bf1c2e400789cd3b",1,"!$('#sheet').hidden&&(CE?.kind==='banker'&&farmReach(CE)||PracticeBoot.a"],
  ["c2b060cb51d011864d0d",1,"sheet(quantity+'<div class=\"row\"><button class=\"btn quiet\" data-a=\"'+act"],
  ["9aafd182ef0bc70ba786",1,"{layout:'inventory',title:verb+' gold',back:MenuFrame.back('Back to bank"],
  ["7498956df05c53757f39",1,"<ul class=\"goods\"><li class=\"good\">${ico('deed')}<div><b>Bless deed</b><"],
  ["eda739fcfd7d654adb77",1,"${wn.map(it => `<li class=\"good\">${ico(it.ic)}<div><b class=\"r-${it.rari"],
  ["5d085d57d656f199a9b4",1,"shopSheet(e,'Your horse stays yours when you dismount.',[{art:stableHors"],
  ["ca9afba01176b4654097",1,"[['equipment','Equipment'],['alchemy','Alchemy']].map(([id,label])=>'<bu"],
  ["2a725fdad874afffa471",1,"craftSlots.map(slot=>'<button data-a=\"slot\" data-s=\"'+slot+'\" aria-press"],
  ["ae8ea61c19841fcc0835",1,"'<button class=\"btn quiet\" data-a=\"workshopkit\" data-id=\"'+kitId+'\">Open"],
  ["1e74420cc75fcce6f67d",1,"sheet(tabs+setup+slots+stock+toggle+'<ul class=\"inv bench-recipes\">'+row"],
  ["35b9ebddd7a43828f5cd",1,"'<button class=\"btn quiet\" data-a=\"enchantmenu\">Enchant equipment</butto"],
  ["cfd51553b78dd5beb4cf",1,"shopkeep(e) { SH.stallkeep(e); },"],
  ["47e7074fbfc0b12b8c18",1,"stallkeep(e) { if(openRegisteredContact(e))return; const st = stall(); s"],
  ["1d8fce829f67fda34bee",1,"sheet('<h2>Dock Cat</h2><p>See its preferred food and learn how to appro"],
  ["5dfcc6016c7a451268c8",1,"'<button class=\"btn solid\" data-a=\"fieldcatkit\" data-entry=\"a11\">Look in"],
  ["4b083b6260210c4ee27e",1,"(fieldPracticeCat()===e?'<button class=\"btn\" data-a=\"fieldcatpractice\">P"],
  ["cde581a0e1da19cc607c",1,"sheet('<h2>Teaching bed care sheet</h2><p>'+instruction+'</p><ul class=\""],
  ["a88c855ea05ae52e5d84",1,"if(CE?.kind!=='farmmarket'||!farmReach(CE)||$('#sheet').hidden||!$('#she"],
  ["e66c5aa0966385681bcf",1,"bless: d => { const it = itemById(d.id); if (!it || it.bless || it.uniqu"],
  ["b5c295b44062b968bc76",1,"insure: d => { const it = itemById(d.id); if (!it || it.bless || it.uniq"],
];

// 6ee5155d retired these startup, settings and recovery call sites.
const retiredSessionRows = [
  ["4a924d8b0b3ac39fd823",1,"function savePanel(){if(PracticeBoot.active)return '';return `${Cloud.co"],
  ["f5cfbc27f5c35cac468b",1,"function backupSheet(){if(PracticeBoot.active)return;sheet(`<h2>Back up "],
  ["7929dbb50936c1ffb7ef",1,"if (sceneUp && $('#title').hidden) restoreEntryScene();"],
  ["a8975d151b3428eb1fb2",1,"if (!$('#title').hidden) title();"],
  ["0221d7f7b4864e24aba2",1,"sheet('<h2>Choose a saved version</h2><p>This device and your account ha"],
  ["334dd22b8f9ec42c4236",1,"Cloud.state='account'; closeSheet(); render(); title();"],
  ["68705f5302d05da67238",2,"const title = $('#title');"],
  ["295bfeff92f118a88863",1,"if (!$('#title').hidden) return;"],
  ["27683e0ddb2673506616",1,"v.innerHTML = '<div class=\"view-close\"><button class=\"pclose\" data-a=\"ta"],
  ["7094103169c42eb87266",1,"if (!$('#title').hidden) Scene.pause();"],
  ["37f29d072bcbf0dac8b6",1,"function showTitle(html, cls) { cancelEntry(); const t = $('#title'); t."],
  ["5f09fc6011502c571f3d",1,"function hideTitle() { stopCreationPreview(); $('#title').hidden = true;"],
  ["5ab2ed3264791b1db9b1",1,"showTitle('<div class=\"tt-box\"><h1>Save needs recovery</h1><p>Brasswake "],
  ["d3bf676a8d90f1dbfdaa",1,"const scrollTop = $('#title [data-world-picker]')?.scrollTop || 0;"],
  ["5918761e982b32761f99",1,"if(!c)return `<button class=\"tt-btn quiet ${slotClass}\" data-a=\"newslot\""],
  ["e6ce11dc4f720caec851",1,"return `<button class=\"tt-btn ${slotClass}${i===A.cur?'':' quiet'}\" data"],
  ["da0703589e37c8675efb",1,"showTitle(`<div class=\"tt-art\"${tbg('J01')}></div><div class=\"tt-box tt-"],
  ["04e93ce00286b40aba84",1,"if (scrollTop) $('#title [data-world-picker]').scrollTop = scrollTop;"],
  ["ca2772564301a84a44fc",1,"`<button type=\"button\" class=\"btn quiet\" data-a=\"practicechoose\" data-id"],
  ["2c521ac5e783ffa7bc61",1,"<button type=\"button\" class=\"btn quiet\" data-a=\"practiceexit\" data-docum"],
  ["b743fc2330226d432cf3",1,"<button type=\"button\" class=\"btn quiet\" data-a=\"practiceselect\">Back</bu"],
  ["fbbafa64d7d6373aad6a",1,"<button type=\"submit\" class=\"btn solid\" data-document-navigation>Start p"],
  ["15d13d522aba9fa15380",1,"const heading = $('#title h1');"],
  ["ae9f13983723d1168135",1,"function delPick() { showTitle(`<div class=\"tt-art\"${tbg('J01')}></div><"],
  ["66d00358695fe8b9ec4e",1,"showTitle(`<div class=\"tt-art\"${tbg('J01')}></div><div class=\"tt-box tt-"],
  ["f1e100163f43b974eace",1,"showTitle(`${art}<div class=\"tt-box tt-slots\"><h1>Final verification</h1"],
  ["bfa5a9fec02e76e0e237",1,"if(!CR||!canvas||$('#title').hidden)return;"],
  ["a09d95c18e12b13a9158",1,"<div class=\"cr-paths\" role=\"group\" aria-label=\"Class\">${PATHS.map(p=>`<b"],
  ["b44eeb56a6239ad1c305",1,"<div class=\"row end\"><button class=\"btn quiet\" data-a=\"totitle\">Back</bu"],
  ["959bc4b7f4d3a9d36e02",2,"$('#title').scrollTop=0;"],
  ["56d863f0e7d0e323c506",1,"$('[data-a=crnext]').disabled=!CR.path||!Prologue.cleanName(CR.name);"],
  ["f7a9dcaab49080704c10",1,"<div class=\"row\"><button class=\"btn sm quiet\" data-a=\"crturn\" data-dir=\""],
  ["2bfdcfb0950bf9c3a476",1,"<div class=\"row end\"><button class=\"btn quiet\" data-a=\"crback\">Back</but"],
  ["1e74837fe4c08406dd34",1,"if(startupPending || !boatActive() || !$('#title').hidden)return;"],
  ["9f1fa873372bb7c9ac4d",1,"if(PracticeBoot.active)return sheet('<h2>Character menu</h2><button clas"],
  ["aca460103409808200e8",1,"sheet(`<h2>Character menu</h2><p class=\"cap2\">Your arrival resumes where"],
  ["3af018aee6751436f20a",1,"<button class=\"btn sm quiet\" data-a=\"snd\" data-k=\"${channel}\" aria-label"],
  ["ddf8147f4e92168c18e4",1,"const choice = (id,label) => `<button type=\"button\" class=\"btn sm ${sele"],
  ["39783651f491d762cf02",1,"data-a=\"weightunits\" data-k=\"${id}\" aria-pressed=\"${selected===id}\">${la"],
  ["a27627f8794d72b24b37",1,"<div class=\"character-return\"><p class=\"eyebrow\">World ${A.world+1} · ${"],
  ["40b5cd10e87c1c278241",1,"<button class=\"btn sm quiet\" data-a=\"${Scene.frameCaptureActive()?'copyf"],
  ["c2c13b27096ec557d33e",1,"<section class=\"sec\"><h2>Save codes</h2><button class=\"btn sm quiet\" dat"],
  ["afe933e75c7334f481d2",1,"if (!$('#title').hidden) return { title: true };"],
  ["1770a5b28fe04fb67d4e",1,"charactersettings:()=>ACT.tab({t:'settings'}),"],
  ["d1d0197ac7fe1ae3dbe4",1,"$(`#view [data-a=weightunits][data-k=${d.k}]`)?.focus({preventScroll:tru"],
  ["23833cd7ad5d5bc2958d",1,"ACT.tab({ t: 'world' });"],
  ["e2317b623bf022d5b895",1,"const button=$('[data-a=crwalk]');"],
  ["764ca957a69dbabe3dd5",1,"export: () => { const code = saveCode(); sheet(`<h2>Save code</h2><p cla"],
  ["6ba1c1d4c7bd72834044",1,"import: () => sheet(`<h2>Load save</h2><p class=\"cap2\">This replaces all"],
  ["4b9f2aaffd2921da6e12",1,"offlinehelp:()=>sheet(`<h2>Play offline</h2><p class=\"cap2\">Download the"],
  ["0ad41aaae302e8569900",1,"$('#view').addEventListener('input', e => {"],
  ["9349b80d0a10c9b6d847",1,"$('#title').addEventListener('submit', event => {"],
  ["eb2f9c42404fe16b0d1f",1,"$('#title').addEventListener('input',e=>{"],
  ["067e23f10a11210a3c0f",1,"$('#title').addEventListener('change',e=>{"],
  ["aa1a4fd9a86ea93ed272",1,"const scroll=$('#title').scrollTop;"],
  ["b784b7c7a0a3a7c9c017",1,"$('#title').scrollTop=scroll;"],
  ["7fdd590db4163385c774",1,"($('#picker-load [data-a=retryentry]')||$('#startup-retry')).focus({prev"],
];

// 1657e713 removed legacy dungeon chest controls and their shared handler.
const preLootDungeon = "d45ec8d53d2193c2e1a4703c44d59643cda5b5444fef1b330c3d86e050355f85";
const retiredDungeonRows = [
  ["89911f26b310573b7510",1,"a.sheet('<h2>'+a.escape(e.name)+'</h2>'+a.spoils(granted)+"],
  ["28f157fd422fe2b081e3",1,"'<p class=\"cap2\">Restocks in 30 min.</p><button class=\"btn quiet\" data-a"],
  ["b7b9a57d9132e62d5005",1,"a.sheet('<p class=\"eyebrow\">'+a.escape(Dungeons.get(t).name)+'</p><h2>'+"],
  ["b49a806f4b958f11bb2f",1,"return name ? `<button class=\"btn solid\" data-a=\"takechestdye\" data-k=\"$"],
  ["98d06e5ce37f8a78ad70",1,"a.sheet('<h2>Chest</h2>'+dyeButton(p,id));"],
];

// Integrated games and combat loot no longer use these old controls.
const retiredGameAndLootRows = [
  ["30ce325f9c17821a2acc",1,"? InventoryPresentation.slotGrid(cells,{chest:true,label:'Loot'})+'<div "],
  ["ad9c5f1e92fed0a6dfdc",1,"sheet(`<div class=\"lootbox\">${contents}${feedback}${victory?.gains||''}<"],
  ["7be6f8b5ff62cdb3e7aa",1,"($('#coach:not([hidden]) [data-a=coachok]')||$('#sheet .sheet-x')).focus"],
  ["3122567a0ff1e6978e40",1,"const houseOpen = () => { closeSay(); closeSheet(); Scene.pause(); $('#e"],
  ["3e3621bac5384d54afe1",1,"function houseClose(net) { felt(0); WH = BJ = null; $('#enc').hidden = t"],
  ["c78983eb1b81d483bcc2",1,"const houseKb = (T, draft, label, first, adapter) => { const task = T.pr"],
  ["546daa7924463c7707f3",1,"const el = $('#enc'), T = House.wheelTables(WH.F), L = WH.last, P = L &&"],
  ["87c702b7d0b6a82e3828",1,"el.innerHTML = `<header class=\"q-head\"><button class=\"q-x\" data-a=\"house"],
  ["bf23fd0524abcad2dfbc",1,"`<button class=\"btn\" data-a=\"bjmove\" data-m=\"${a}\" data-turn=\"${BJ.turn}"],
  ["809071db60176ba99dec",1,"else dock = `<div class=\"pk-sizes\">${[1, 2, 5, 10].map(m => `<button cla"],
  ["0c3460cd45bff9fb8a9b",1,"el.innerHTML = `<header class=\"q-head\"><button class=\"q-x\" data-a=\"house"],
  ["c2faea74e88999a3a22c",1,"if(d.id==='bet')ACT.whmode({m:'bet'});"],
  ["3897e2739d2413200413",1,"sheet(`${lootHTML(part.it)}${GearScreen.details(part.it, {owned:false})}"],
  ["ac7ae40a7e7cc43804ce",1,"<div class=\"row end menu-actions\"><button class=\"btn solid\" data-a=\"loot"],
  ["8f9b8aadedb6ea31f00c",1,"{layout:'inventory',title:part.nm,corpseLoot:!LB.e.mine,back:MenuFrame.b"],
  ["ddaa36dba445b9537492",1,"$('#sheet [data-a=backlootgear]').focus({preventScroll:true});"],
  ["312fafcf40f7bf2cfa1a",1,"$(`#sheet [data-a=inspectlootgear][data-i=\"${+d.i}\"]`)?.focus({preventSc"],
  ["412b68beb5286284b9e8",1,"lootone: d => { lootTake(+d.i); lootDone(); }, lootall:lootAll, lootclos"],
  ["c71f33f5745b0d43ecc8",1,"if(LB?.victory && $('#sheet .lootbox')){"],
  ["990632b7bf266fc19075",1,"const card=$('#sheet .sheet-card'), scroll=card.scrollTop;"],
  ["278ba54d2e2d00c3cb2b",1,"card.querySelector('[data-a=fcompare]')?.focus({preventScroll:true});"],
];

// Older standalone source predates the registered startup and lesson document.
const retiredStartupAndReferenceRows = [
  ["4f655e0f5776cf733ab7",1,"sheet('<h2>Your first SQL queries</h2><p>A table holds records. Each row"],
  ["57abe709889702847b47",1,"$('#app').classList.toggle('prologue',boatActive() && $('#title').hidden"],
  ["06f46ce843c34d1ec234",1,"if(!boatActive() || !$('#title').hidden) $('#onboard').hidden=true;"],
  ["de8ecc0bf2214b514d47",1,"$('#title button')?.focus({preventScroll:true});"],
];

// 9085628a removed these exact routed controls and source references.
const retiredRolloutRows = [
  ["099b8458c6e8f52562a8",1,"function furnitureHTML(h) {return `<section class=\"sec\"><h2>Crafted furn"],
  ["bc7e77e3ce2eb665cfb7",1,"backstab:e=>{const why=backstabReason(e);return why?(backstabNotes[why]|"],
  ["ffe0bc23d8724b7126e1",1,"finish:(note,gains)=>{if(!F)return;F.after=`<p>${esc(note)}</p>${gainLin"],
  ["bd0a45c14838efdd341c",1,"const sql=$('#fight #sql')?.value||'';if(!sql.trim())return toast('Write"],
  ["13c345e95f4ef8efc92a",1,"const el = $('#fight'), f = F.foe, t = F.r, workspace = F.st === 'prompt"],
  ["ee9276d453bdba12d06a",1,"? '<button type=\"button\" class=\"battle-query-close\" data-a=\"combatback\" "],
  ["7a915310a4e8bc321022",1,": `<div class=\"f-head\"><b>${esc(F.title)}</b><div class=\"f-btns\">${F.act"],
  ["22b19fd60df77399c6c2",1,"} if(F.act==='steal'&&F.st==='prompt'&&(F.kind!=='adventurer'||F.prizeGo"],
  ["cf72aaabd45ebd8d281e",1,"const fHintBtn = () => { const max = F.noHint ? 0 : 2; if (F.noHint) ret"],
  ["90fbe7232031763d6e6c",1,"function fShow() {if(!F||F.st!=='prompt'||F.shown||F.noHint)return;stash"],
  ["33f79376b5dc2a4d440a",1,"closeSay(); closeSheet(); DU = Object.assign({ st: 'prompt', score: [0, "],
  ["1cf2f0c58aad642fdbd2",1,"$('#fight').hidden = false; $('#nav').hidden = true; $('#world-contact')"],
  ["7b339746bf570765207a",1,"const el = $('#fight'), D = DU; let h = '';"],
  ["58675ca2434b74a89b92",1,"if (D.mode === 'practice') h = `<div class=\"f-head\"><div><b>Training dum"],
  ["c522c61758f4b917471a",1,"h = `<div class=\"f-head\"><div><b>${esc(D.a.name)} ${pips(D.score[0])} · "],
  ["39aa6aba0ee4eabf83b9",1,"else h += `<p class=\"cap2\"><b>${esc(x.name)}</b> wins the round with:</p"],
  ["5d15a7273062e6dec9c5",1,"h = `<div class=\"f-head\"><div><b>You ${pips(D.score[0])} · ${pips(D.scor"],
  ["e16f56ed67428cdd17d3",1,"h += `<div class=\"verdict ${D.mine ? 'ok' : 'err'}\"><p>${D.mine ? 'You t"],
  ["1db516c341774f0c1330",1,"const registration = owner ? '<button class=\"btn solid\" data-a=\"capitalr"],
  ["c4c51d552b11ee4037bc",1,": run && !ownerExists ? '<button class=\"btn quiet\" data-a=\"capitalforfei"],
  ["6b0d3228ca006e51ea67",1,": canEnter ? `<button class=\"btn solid\" data-a=\"capitalenter\"${S.gold < "],
  ["f4b9f89765f0afba8d41",1,"sheet(`<h2>Aldermoot poker room</h2><h3>Capital Open</h3><p>Saturday and"],
  ["bb2bc321595826af060a",1,"if (!confirm) return sheet('<h2>Forfeit Capital Open?</h2><p>Your weeken"],
  ["881cb04c05957543bb31",1,"coach('poker'); closeSay(); closeSheet(); S.pk = S.pk || { n: 0, net: 0 "],
  ["cc6f8263c60a05f7df85",1,"function pkHide() { felt(0); PK = null; $('#enc').hidden = true; $('#enc"],
  ["18b3160a547c0a80a9cb",1,"const tabs = last ? `<div class=\"tally-history-tabs\"><button class=\"tall"],
  ["31f0e9df7ded00071f17",1,"const el = $('#enc'), h = PK.h, L = !h.over && h.to === 0 ? Poker.legal("],
  ["83eecbb11068926d1521",1,"const title = `<header class=\"tally-head\"><h2>${PK.open?'Capital Open':P"],
  ["fee812d2feee2b3b9ed8",1,"main=`<div class=\"tally-guide\"><button class=\"tally-key\" data-a=\"pkback\""],
  ["ba84cb105826eb9fee51",1,"else if (h.over) dock = `<h3>Hand complete</h3><p class=\"pk-res\">${PK.op"],
  ["3f8d1e38e3a266660073",1,"const shortcuts = presets.map(([label, value]) => `<button class=\"tally-"],
  ["694b61c490e759882d2e",1,"const sizes = L.canRaise ? `<div class=\"tally-sizing\"><div class=\"tally-"],
  ["ba4851420f1deb1dc2ba",1,"<div class=\"tally-presets\">${shortcuts}<button class=\"tally-key\" data-a="],
  ["2027fbcb5845094ef33c",1,"dock = `<h3>Your turn</h3>${sizes}<div class=\"tally-acts\">${L.check ? ''"],
  ["11e3f14672d79d5548ae",1,"${L.canRaise ? `<button class=\"tally-key primary\" data-a=\"pkact\" data-t="],
  ["3b3668db2078597176c1",1,"<button class=\"tally-key read\" data-a=\"pkread\"${spent ? ' disabled' : ''"],
  ["bd8cf182b362b109e9ab",1,"sheet(`<h2>Furnish ${esc(room.home.name)}</h2><button class=\"btn\" data-a"],
  ["6efaaed9aa59791e7c72",1,"${HousingFurnishings.editableBy(piece,S.uid)?`<button class=\"btn\" data-a"],
  ["19f4e8b7a1859c5cd425",1,"<section class=\"sec\"><h3>From your bag</h3><ul class=\"goods\">${furnishin"],
  ["9f47956e0e68fbe10c28",1,"<div class=\"row wrap\">${[['west','←'],['north','↑'],['south','↓'],['east"],
  ["45169600d9d5ae863550",1,"<button class=\"btn\" data-a=\"furnishrotate\">Rotate</button></div><div cla"],
  ["91738a3f048f91be86a3",1,"<button class=\"btn quiet\" data-a=\"furnishcancel\">Cancel</button>"],
  ["be035c3ed721f2d3bdb8",1,"<button class=\"btn solid\" data-a=\"furnishcommit\"${why?' disabled':''}>${"],
  ["ae0a72c1390696460959",1,"else if(focusKey)Array.from(bar.querySelectorAll('button')).find(b=>b.da"],
  ["a2affe9262d1b1b97cc7",1,"sheet(`<h2>Household recovery</h2><ul class=\"goods\">${rows.map(piece=>`<"],
  ["c62129a6b9bc76c33136",1,"const row = (it, a, lab) => `<li class=\"good\">${itemIcon(it)}<div><b cla"],
  ["e74e2b937e57080e2f96",1,"const sw = (kind, list, cur) => `<div class=\"swatches\">${list.map(p => `"],
  ["9eb7bea9ea058fc3a3bc",1,"canSleep(h)?'<button class=\"btn sm\" data-a=\"hbed\" data-h=\"'+esc(h.id)+'\""],
  ["57c96e4b4b3ee45fab0a",1,"h.pad?'<span class=\"pill ok\">Teleport pad installed</span>':'<button cla"],
  ["19f15be3a8fcc86c6d2e",1,"outside?'<button class=\"btn sm\" data-a=\"estateenter\" data-id=\"'+esc(h.id"],
  ["54d56a97513b5e2951ae",1,"h.layout===2?'':'<button class=\"btn sm\" data-a=\"estaterelocate\" data-id="],
  ["b3efcfad40c77d35a12f",1,"nextEstateTier(h)?'<button class=\"btn sm\" data-a=\"estateupgrade\" data-id"],
  ["f262f54a162566738dd8",1,"'<button class=\"btn sm\" data-a=\"farmhome\" data-id=\"'+esc(h.id)+'\">Househ"],
  ["97055a9a7f1f1a2744a5",1,"h.blueprint&&outside?'<button class=\"btn sm\" data-a=\"estatestall\" data-i"],
  ["5b5283d2c71b8dd4eefd",1,"h.blueprint&&outside?'<button class=\"btn sm\" data-a=\"estateplot\" data-id"],
  ["ca7fe1ddec9cc11af671",1,"'<button class=\"btn sm\" data-a=\"studyshelf\" data-h=\"'+esc(h.id)+'\">Study"],
  ["535ff12739e099a7a8cd",1,"const abandon=outside?'<details class=\"home-abandon\"><summary>Abandon pr"],
  ["a0a3f1be9b99f4142cd7",1,"sheet('<p class=\"cap2\">'+esc(region(h.r).name)+' · '+esc(estateStyle(h)?"],
  ["d9b3ed6167ac70180cc4",1,"${(h.xch || 0) < 4 ? `<li class=\"good\">${ico('chest')}<div><b>Another ch"],
  ["c6f7ebcaefbfdb16138a",1,"${h.fbed || craftedPiece(h,'bed') || !canSleep(h) ? '' : `<li class=\"goo"],
  ["ea027bf827a2a40afa46",1,"${h.garden ? `<li class=\"good\">${ico('apple')}<div><b>Garden</b><small>$"],
  ["1bd8d5cc80bbf0687d33",1,"lookout(e) { CE = e; if (gid() === 'tower') { gDone('tower'); return dlg"],
  ["a72c7608d4b6566a2fab",1,"combatdetails:()=>{if(F?.live&&F.res)sheet('<h2 class=\"combat-details\">L"],
  ["7c09493f79154a41f4ee",1,"pages: () => { coach('shop'); const t = here(); sheet(`<p class=\"eyebrow"],
  ["68a2d31e095729a5bf49",1,"buypage: d => { const p = pageById(d.id); if (!p || owned(p.id) || S.gol"],
  ["a57fb6f71814700ce699",1,"rest: d => {if(activePursuit())return toast('Lose your pursuer before re"],
  ["165c5506b50256d7ddc9",1,"casino: () => CE && SH.casino(CE), pkrules: d => pkRules(+d.r || here())"],
  ["56f5addef63501bdc857",1,"help: () => helpSheet(), hint: () => takeHint(), fhint: () => fHint(), f"],
];
// The assembled market owns the former sale and stand panels.
const farmMarketBaseline = "55a7b1a8b92b6897048545e5d9629824ce33d83e553a984713daeaadcda2b7cc";
const retiredSaleRows = [
  ["c273c141ba3eb347fbc5",1,"sheet(`${merchantTabs('sell',true)}${InventoryPresentation.merchantRows("],
  ["6f04ed0f8b5788aab094",1,"${items.some(it=>it.rarity==='common')?'<button class=\"btn quiet\" data-a"],
  ["db652b429a5b07140ada",1,"sheet(`<h2>Review this sale</h2><p>You are selling to ${esc(vendor.name)"],
  ["a879bc99aacc8489ba4e",1,"closeSheet();render();toast(`Sold for ${done.net} gold`);if(!S.firstDay&"],
];
const retiredFarmMarketRows = [
  ["300d85f4d0b06f072bb6",1,"heading(host.region(entity.r)+' farmers’ market',wallet()+`<div class=\"r"],
];

// Startup recovery lives outside the inert game panel. Admit only the two
// reviewed loading-cover controls with their current character and save guards.
function entryAudioInventory(sources, game) {
  const file = 'game/src/shell.html';
  const shell = sources.get(file)?.replace(/\r\n/g, '\n') ?? '';
  if (!scopedBridgeBody(shell, {
    start: '<section id="artload" aria-label="Loading Brasswake">',
    end: '<template id="game-styles"><style>',
    digest: 'ff8b28cfba910bea7effc206f9cfb05c9bf2f627eca1d4ec12605babe695da91',
  }) || !scopedBridgeBody(game, {
    start: '  function paintEntry(){',
    end: '  function enterPreparedScene(finish,restoreScene){',
    digest: 'f015b849a6998ec6bf3d1f9c747f19bb0bfb44806bcfe8080fda8d544ace0e55',
  })) return [];
  const ids = [...shell.matchAll(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)]
    .map(match => match[1] ?? match[2] ?? match[3]);
  for (const id of ['startup-sound-retry', 'startup-sound-continue']) {
    if (ids.filter(found => found === id).length !== 1 ||
        game.split("$('#" + id + "').addEventListener(").length !== 2) return [];
  }
  return ['61f68d7ad8e9d1450c99', '93fad426425ce773c69f'].map(fingerprint => ({
    file, fingerprint, count: 1, owner: 'A', retireBy: '5',
    reason: 'Guarded sound recovery on the startup cover while the game is inert'
  }));
}

function sourceInventory(sources) {
  const file = 'game/src/game.js';
  const text = sources.get(file)?.replace(/\r\n/g, '\n') ?? '';
  const digest = createHash('sha256').update(text).digest('hex');
  const historical = digest === standaloneGame || digest === preActivityGame;
  const inventory = !historical ? [...legacy, ...entryAudioInventory(sources, text)] : [
    ...legacy.map(entry => entry.file === file && entry.fingerprint === "b4e86a969ae670638418"
      ? {...entry, count: entry.count + 2} : entry),
    ...retiredActivityRows.map(([fingerprint, count, excerpt]) =>
      ({file, fingerprint, count, excerpt, owner: 'J', retireBy: '5', reason: 'Standalone pre-activity source'})),
  ];
  const mapFile = 'game/src/cartography_screen.js';
  const mapText = sources.get(mapFile)?.replace(/\r\n/g, '\n') ?? '';
  const mapBaseline = createHash('sha256').update(mapText).digest('hex') === prePlacesMap;
  const records = (path, owner, rows) => rows.map(([fingerprint, count, excerpt]) =>
    ({file: path, owner, fingerprint, count, excerpt, retireBy: '5', reason: 'Exact baseline replay'}));
  const dungeonFile = 'game/src/dungeon_play.js';
  const dungeonText = sources.get(dungeonFile)?.replace(/\r\n/g, '\n') ?? '';
  const dungeonBaseline = createHash('sha256').update(dungeonText).digest('hex') === preLootDungeon;
  const farmFile = 'game/src/farm_screen.js';
  const farmText = sources.get(farmFile)?.replace(/\r\n/g, '\n') ?? '';
  const farmBaseline = createHash('sha256').update(farmText).digest('hex') === farmMarketBaseline;
  // A save-failure alert lives in the scene shell. Its one reviewed button
  // is valid only with the scoped registration and exact launcher binding.
  const backupHandlers = text.match(/^  function openSaveWarningBackup\(event\) \{\n(?:    [^\n]*\n)+  \}$/gm) ?? [];
  const backupBindings = text.match(/^  \$\('#save-warning-backup'\)\.addEventListener\('click', openSaveWarningBackup\);$/gm) ?? [];
  const backupLauncher = backupHandlers.length === 1 && backupBindings.length === 1 &&
    createHash('sha256').update(backupHandlers[0]).digest('hex') ===
    '66d371c1176ba0139fbeebae9a3656748c4cad76aa79701748467513d7194bed';
  const sqlReviewLauncher = text.split('\n').filter(line => line === '    sqlfeedback: inspectCombatSql,').length === 1;
  const approved = [...inventory, ...practiceToolbarInventory(sources, text),
    ...(sqlReviewLauncher ? [{file:'game/src/shell.html', fingerprint:'55426e9359786e873ec9', count:1,
      owner:'A', retireBy:'5', reason:'Combat HUD launcher for the active optional SQL review'}] : []),
    ...(backupLauncher ? [{ file: 'game/src/shell.html', fingerprint: '64726359bd4a6ef2402c',
      count: 1, owner: 'A', retireBy: '5', reason: 'Scoped external launcher for settings.saves.backup' }] : []),
    ...(historical ? records(file, 'A', retiredRolloutRows) : []),
    ...(historical ? records(file, 'D', retiredSaleRows) : []),
    ...(farmBaseline ? records(farmFile, 'H', retiredFarmMarketRows) : []),
    ...(dungeonBaseline ? records(dungeonFile, 'J', retiredDungeonRows) : []),
    ...(historical ? records(file, 'G', retiredContactRows) : []),
    ...(historical ? records(file, 'D/H', retiredMarketRows) : []),
    ...(historical ? records(file, 'K', retiredSessionRows) : []),
    ...(historical ? records(file, 'J', retiredGameAndLootRows) : []),
    ...(historical ? records(file, 'A', retiredStartupAndReferenceRows) : []),
    ...(mapBaseline ? records(mapFile, 'I', retiredMapRows) : []),
  ];
  if (digest !== standaloneGame) return {legacy: approved, bridges: digest === preActivityGame
    ? [...bridges,
      {file, fingerprint: "11bd881e6986c4493573", excerpt: "return ACT[command]?.({});",
        owner: "A", count: 1, retireBy: "5", reason: "Exact baseline replay"},
      {file, fingerprint: '0fba1d8c1a65c25b8135', count: 1, owner: 'A', retireBy: '5', reason: 'Exact baseline replay'},
      ...retiredContactBridges.map(([fingerprint, excerpt]) =>
      ({file, fingerprint, excerpt, owner: 'G', count: 1, retireBy: '5', reason: 'Exact baseline replay'})),
      ...retiredMarketBridges.map(([fingerprint, excerpt]) =>
      ({file, fingerprint, excerpt, owner: 'D/H', count: 1, retireBy: '5', reason: 'Exact baseline replay'}))]
    : [...bridges, ...scopedBridgeMarkers(file, text, scopedGameBridges)]};
  const standalone = approved.filter(entry => entry.file !== file || !replaced.has(entry.fingerprint));
  return {legacy: [...standalone, ...standaloneRows.map(([fingerprint, count, excerpt]) =>
    ({file, fingerprint, count, excerpt, owner: 'A', retireBy: '5', reason: 'Standalone legacy source'}))], bridges: []};
}

module.exports = {sourceInventory, scopedBridgeMarkers};
