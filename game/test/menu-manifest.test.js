const assert = require('node:assert/strict');
const test = require('node:test');
const MenuManifest = require('../src/menu_manifest');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const gameSource = readFileSync(require.resolve('../src/game.js'), 'utf8');

function liveGameFunctions(...names) {
  return names.map(name => {
    const start = gameSource.indexOf('\n  function ' + name + '(');
    assert.ok(start >= 0, name + ' exists in game.js');
    // Top-level game functions close at two-space indentation.
    const end = /^  }\r?$/gm;
    end.lastIndex = start + 1;
    const closingLine = end.exec(gameSource);
    assert.ok(closingLine, name + ' has a closing line in game.js');
    return gameSource.slice(start, closingLine.index + 3);
  }).join('\n');
}

test('the production manifest binds each provider to its own host and disposes player instances', () => {
  const market = {};
  const places = { providers: [{ create: () => ({ id: 'places' }) }] };
  const player = { host: {}, journal: { create: () => ({ id: 'journal' }) } };
  const disposed = [];
  player.disposeFrame = entry => disposed.push(entry);
  const factory = (id, expected) => ({
    create(host) {
      assert.equal(host, expected);
      return { id };
    }
  });
  const bindings = MenuManifest.create({ market, places, player }, {
    MenuMarket: factory('market', market),
    MenuBag: factory('bag', player.host),
    MenuLedger: factory('ledger', player.host)
  }).map(provider => provider.create());
  assert.deepEqual(bindings.map(binding => binding.id), ['market', 'places', 'bag', 'ledger', 'journal']);
  bindings[2].discard(1);
  bindings[3].discard(2, { reason: 'section' });
  bindings[3].discard(3, { reason: 'close' });
  assert.deepEqual(disposed, [1, 3]);
});


{
  const load = name => require('../src/' + name);
  test('live Places and navigation open numeric-world quotes and unaffordable details', () => {
    const registry = require('../src/menu_registry').create();
    const { create } = load('menu_navigation');
    const scope = () => ({ actorId:'player', worldId:0, sessionId:'session' });
    const actor = { uid:'player' };
    const vendor = { kind:'architect' };
    let quote;
    const router = create({ scope, validate:entry=>registry.get(entry.pageId)?.availability(entry) });
    const route = router;
    const places = load('menu_places_host').create({
      current:()=>({ actor, world:0, vendor }), entities:()=>[vendor], canOpenContact:()=>true,
      route:()=>route,
      estate:{
        architect:(_vendor,entry)=>({
          available:true, quote,
          stock:[
            {id:'1-cottage',label:'Cottage',price:4000,affordable:true},
            {id:'1-manor',label:'Manor',price:60000,affordable:false,details:'Twelve by nine'}
          ]
        }),
        issueQuote:id=>id==='1-cottage' ? (quote={token:'q1',confirmable:true}) : null,
        showDetails:(_vendor,id,entry)=>route.push({pageId:entry.pageId,
          npcId:entry.npcId,contactId:entry.contactId,detailsId:id}),
        confirmQuote:()=>{throw new Error('Review must never purchase');}
      }
    });
    const bindings = places.providers.map(provider=>provider.create());
    for(const page of bindings.flatMap(provider=>provider.pages))registry.register(page);
    registry.validate();
    const housing = bindings[1];
    assert.equal(places.openContact(places.beginContact(vendor)),true);
    const architect = route.current();
    assert.equal(housing.view(architect).rows.find(row=>row.id==='1-manor').enabled,false);
    assert.equal(housing.dispatch('estate-details','1-manor',architect).status,'ok');
    assert.equal(housing.view(route.current()).details,'Twelve by nine');
    assert.equal(route.back().status,'ok');
    assert.equal(housing.dispatch('quoteestate','1-cottage',route.current()).status,'ok');
    assert.equal(route.current().pageId,'estate.quote');
    assert.equal(route.current().worldId,0);
    assert.equal(route.current().sessionId,'session');
    assert.equal(housing.view(route.current()).dock.actions[0].targetId,'q1');
  });

  test('assembled production providers register every approved destination', () => {
    const registry = require('../src/menu_registry').create();
    const places = load('menu_places_host').create({});
    const player = load('menu_player_host').create({ rules: {} });
    const market = load('menu_market_host').create({});
    const providers = MenuManifest.create({ market, places, player }, {
      MenuMarket:load('menu_market'), MenuBag:load('menu_bag'), MenuLedger:load('menu_ledger')
    });
    for (const provider of providers) {
      for (const page of provider.create().pages) registry.register(page);
    }
    registry.validate();
    for (const id of ['market', 'shop.stallkeeper', 'market.services.stand', 'bag.items',
      'bag.kit', 'bag.item', 'ledger.progress', 'ledger.circle', 'ledger.titles',
      'journal.tasks', 'dialogue.town', 'estate.architect', 'estate.quote', 'estate.placement']) {
      assert.equal(registry.get(id)?.id, id);
    }
  });
}


test('committed blueprint returns through Back before the purchase quote is cleared', () => {
  const actor = { uid:'actor', gold:30000, deeds:[] };
  const vendor = {};
  const plan = { id:'1-cottage', name:'Tallyport cottage', price:4000, w:5, h:5, floors:1 };
  const toasts = [];
  let page = { pageId:'estate.quote', quoteToken:'q1', instanceId:2, callerInstanceId:1 };
  const ctx = {
    deedQuote:{ token:'q1', owner:actor, vendor, world:0, blueprint:plan.id, purse:4000 },
    S:actor, CE:vendor, A:{world:0}, menuOwner:null, menuAccount:null, menuSerial:0,
    registeredStartup:false, menuTitle:false,
    Estates:{plan:id=>id===plan.id?plan:undefined},
    architectReach:()=>true, blueprintName:row=>row.name, estateMoney:amount=>amount + ' gold',
    menuRejected:reason=>({ status:'rejected', reason }),
    funds:()=>actor.gold, pay:amount=>{actor.gold-=amount;}, farmCommit:change=>change(),
    registeredMenus:{
      current:()=>page,
      back:()=>{
        assert.equal(ctx.deedQuote.token,'q1');
        page={ pageId:'estate.architect' };
      },
      close:()=>assert.fail('This quote has an architect caller')
    },
    crypto:{randomUUID:()=> 'deed-1'}, toast:line=>toasts.push(line)
  };
  const scopeSource = liveGameFunctions('menuScope', 'currentMenuEntry');
  vm.runInNewContext(scopeSource + liveGameFunctions('registeredQuote', 'confirmRegisteredQuote'),ctx);
  const scope = ctx.menuScope();
  Object.assign(page, scope);
  assert.equal(ctx.confirmRegisteredQuote('old-token').status,'rejected');
  if (ctx.currentMenuEntry) {
    page.sessionId = 'old-session';
    assert.equal(ctx.confirmRegisteredQuote('q1').status,'rejected');
    assert.equal(actor.gold,30000);
    assert.deepEqual(actor.deeds,[]);
    assert.equal(page.pageId,'estate.quote');
    assert.equal(ctx.deedQuote.token,'q1');
    Object.assign(page, scope);
  }
  if (scopeSource.includes('registeredStartup')) {
    ctx.registeredStartup = true;
    const actorless = ctx.menuScope();
    assert.equal(actorless.actorId, undefined);
    assert.notEqual(actorless.sessionId, scope.sessionId);
    assert.equal(ctx.confirmRegisteredQuote('q1').status,'rejected');
    assert.equal(actor.gold,30000);
    assert.deepEqual(actor.deeds,[]);
    ctx.registeredStartup = false;
    Object.assign(page, ctx.menuScope());
  }
  assert.equal(ctx.registeredQuote('q1').title,'Review blueprint');
  assert.equal(ctx.registeredQuote('q1').price,4000);
  assert.equal(ctx.registeredQuote('q1').icon,'blueprint-1-cottage');
  assert.equal(ctx.registeredQuote('q1').details,'Tallyport cottage · 5 × 5 · 1 floor');
  assert.equal(ctx.confirmRegisteredQuote('q1').status,'committed');
  assert.equal(page.pageId,'estate.architect');
  assert.equal(ctx.deedQuote,null);
  assert.equal(ctx.confirmRegisteredQuote('q1').status,'rejected');
  assert.equal(actor.gold,26000);
  assert.equal(actor.deeds.length,1);
  assert.deepEqual(toasts,['Blueprint added to your bag.']);
});

test('placement copy keeps the site restriction, payment breakdown and upgrade recovery', () => {
  const ctx = {
    funds:()=>250, farmState:()=>({gold:55}), blueprintName:plan=>plan.name,
    estateMoney:amount=>amount + ' gold',
    HousingFurnishings:{pieces:home=>home.pieces}
  };
  vm.runInNewContext(liveGameFunctions('estatePlacementCopy'),ctx);
  const placement={kind:'upgrade',blueprint:{name:'Tallyport manor'},home:{pieces:[1,2]}};
  const inTown=ctx.estatePlacementCopy(placement,{quote:{why:'town'}});
  assert.equal(inTown.reason,'Choose a site outside town.');
  assert.equal(inTown.confirmable,false);
  const quote=ctx.estatePlacementCopy(placement,{quote:{price:400,objects:['tree'],why:null}});
  assert.equal(quote.label,'Buy upgrade');
  assert.equal(quote.summary,'1 object to clear · 400 gold · purse and bank · 250 gold available · short 150 gold');
  assert.equal(quote.recovery,'2 placed items will move to Household recovery.');
  assert.equal(quote.confirmable,false);
});

test('Ledger mounts a connected #view and restores the previous view on suspend', () => {
  const original = { id:'view', hidden:true, removeAttribute(name){delete this[name];} };
  const stage = { hidden:false };
  const connected = [original];
  const view = {
    dataset:{}, addEventListener(){}, querySelector(){return null;},
    removeAttribute(name){delete this[name];}
  };
  const slot = { append(node){if(!connected.includes(node))connected.push(node);} };
  const ctx = {
    document:{createElement:()=>view},
    MenuPlayerHost:{retainActivity:(node,hooks)=>({
      ...hooks,
      mount(target){target.append(node);hooks.mount();}
    })},
    $: selector => selector==='#stage' ? stage : connected.find(node=>node.id==='view') ?? null,
    tab:'world', lsub:'grimoire', con:{editing:true}, routeWorkspaceClick() {},
    render(){
      assert.equal(ctx.$('#view'),view);
      assert.equal(original.id,undefined);
      assert.ok(connected.includes(view));
    }
  };
  vm.runInNewContext(liveGameFunctions('registeredLedgerActivity'),ctx);
  const activity=ctx.registeredLedgerActivity('sandbox',{});
  activity.mount(slot);
  assert.equal(ctx.con.editing,true);
  ctx.con.editing=false;
  activity.suspend();
  assert.equal(ctx.$('#view'),original);
  activity.resume();
  assert.equal(ctx.$('#view'),view);
  assert.equal(ctx.con.editing,false);
});

test('the registered Sandbox offers one working Browse tables control', () => {
  const MenuLedger = require('../src/menu_ledger');
  const header = { classList: { add() {} }, append() {} };
  const buttons = [];
  const toolbar = { append: (...nodes) => buttons.push(...nodes) };
  const nodes = [header, toolbar, { dataset: {} }, {}];
  const editorSlot = {};
  const view = {
    querySelector: selector => selector === '.legacy-sql-workbench' ? editorSlot : null,
    prepend: node => assert.equal(node, header)
  };
  const editorMounts = [];
  const ctx = {
    con: { editing: true }, boatActive: () => false,
    kbHTML: () => '<div class="legacy-sql-workbench"></div>',
    drawNativeWorkbench: node => editorMounts.push(node),
    document: { createElement: () => nodes.shift() },
    mountQueryWorkspace: node => assert.equal(node, view),
    sandboxTableNames: () => ['my_bag']
  };
  const source = liveGameFunctions('mountSandboxWorkspace', 'registeredLedger', 'vLedger');
  vm.runInNewContext(source, ctx);
  const markup = ctx.vLedger('sandbox');
  assert.doesNotMatch(markup, /<button|Browse tables|conedit|sandboxatlas/);
  assert.match(markup, /legacy-sql-workbench/);
  const entry = { pageId: 'ledger.progress', section: 'sandbox' };
  const routes = [];
  const ledger = MenuLedger.create({
    available: active => active === entry,
    workspaceView: () => ({ mount: () => ctx.mountSandboxWorkspace(view) }),
    readLedger: ctx.registeredLedger,
    route(intent, active) { routes.push([intent, active]); }
  });
  const model = ledger.view(entry);
  model.workspace.mount();
  assert.deepEqual(editorMounts, [editorSlot]);
  assert.deepEqual(buttons.map(button => button.textContent), ['Reset copy', 'Help']);
  const actions = [...(model.actions ?? []), ...(model.dock?.actions ?? []), ...(model.rows ?? [])];
  const browse = actions.filter(action => action.label === 'Browse tables');
  assert.equal(browse.length, 1);
  assert.equal(browse[0].id, 'ledger.tables');
  ledger.dispatch(browse[0].id, null, entry);
  assert.deepEqual(routes, [[{ type: 'push', pageId: 'ledger.sandbox.tables' }, entry]]);
});


test('native SQL workbench reuses the mounted editor and guards draft and Run by scope', () => {
  const element = () => ({
    dataset: {}, children: [], listeners: {}, attrs: {},
    append(...nodes) { this.children.push(...nodes); },
    prepend(...nodes) { this.children.unshift(...nodes); },
    addEventListener(type, listener) { this.listeners[type] = listener; },
    closest() { return null; },
    setAttribute(key, value) { this.attrs[key] = value; },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  });
  const keyboard = element(), input = element(), tools = element();
  const highlight = element(), controls = element(), slot = element();
  controls.closest = () => keyboard;
  slot.isConnected = true;
  slot.querySelector = selector => ({
    textarea: input, '.combat-query-highlight': highlight, '.combat-query-controls': controls,
    '.combat-query-tools': tools, '.combat-query-writing': keyboard
  })[selector] ?? null;
  let mounts = 0, submits = 0, session, canRun = true;
  const ctx = {
    KB: { task: { schemaOnly: true }, tables: ['clinic'], run: 'Run', list: 'cmd' },
    Q: { kind: 'work', draft: 'SELECT ' }, S: {}, A: { world: 1 }, COLS: { clinic: ['id'] },
    registeredMenus: { current: () => null }, registeredLegacy: undefined,
    ready: true, document: { createElement: element }, sqlHelp: () => null,
    MenuSqlWorkbench: { create(_id, model) {
      session = model;
      return { mount(node) { assert.equal(node, slot); mounts++; }, update() {}, beforeRun: () => canRun };
    } },
    jMenuId: () => 1, combatReferenceCommands: () => [['Core', ['SELECT']]],
    editCombatQuery() {}, saveLessonDraft() {}, runNativeSql() { submits++; }
  };
  vm.runInNewContext('const nativeWorkbenchBySlot = new WeakMap();\n' + liveGameFunctions('drawNativeWorkbench'), ctx);
  ctx.drawNativeWorkbench(slot);
  ctx.drawNativeWorkbench(slot);
  assert.equal(mounts, 1);
  assert.equal(input.id, 'sql');
  assert.equal(session.draft(), 'SELECT ');
  assert.deepEqual(session.columns.clinic, ['id']);
  session.edit('SELECT id');
  const run = slot.children.flatMap(node => node.children).find(node => node.dataset.fn === 'run');
  run.listeners.click({ stopPropagation() {} });
  assert.equal(submits, 1);
  assert.equal(ctx.Q.draft, 'SELECT id');
  canRun = false;
  run.listeners.click({ stopPropagation() {} });
  assert.equal(submits, 1);
  canRun = true;
  ctx.A.world = 2;
  session.edit('stale');
  run.listeners.click({ stopPropagation() {} });
  assert.equal(ctx.Q.draft, 'SELECT id');
  assert.equal(submits, 1);
});

test('Equipment mounts and updates the retained live paper doll', () => {
  const paints = [];
  const routed = [];
  const pushed = [];
  const equipment = {};
  const entry = { pageId: 'bag.items', instanceId: 1 };
  let current = true;
  let workspace;
  function makeNode(tag) {
    const node = {
      tag, children: [], dataset: {}, attributes: {}, events: new Map(),
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      focus: options => assert.equal(options.preventScroll, true),
      setAttribute(name, value) { this.attributes[name] = value; },
      addEventListener(name, handler) { this.events.set(name, handler); },
      removeEventListener(name, handler) {
        assert.equal(this.events.get(name), handler);
        this.events.delete(name);
      },
      contains(other) { return this === other || this.children.some(child => child.contains(other)); }
    };
    node.classList = { contains: cls => node.className.split(' ').includes(cls) };
    return node;
  }
  function find(node, match) {
    if (match(node)) return node;
    return node.children.map(child => find(child, match)).find(Boolean);
  }
  const context = {
    document: { createElement: makeNode }, SLOTS: ['weapon'], ART: true, ArtData: { body: true },
    S: { eq: equipment },
    bagSlotName: id => id === 'weapon' ? 'Weapon' : id,
    gearById: id => id === 'hoe' ? { id, slot: 'weapon', name: 'Hoe', rarity: 'common' } : undefined,
    itemIcon: item => '<i>' + item.name + '</i>',
    registeredMenus: { current: () => entry, push: intent => pushed.push(intent) },
    currentMenuEntry: active => current && active === entry,
    registeredPlayer: { host: { route(intent, active) { routed.push([intent, active]); } } },
    registeredResult() {},
    sceneUp: true,
    app: () => 'worn appearance',
    Scene: { drawDoll(node, appearance) { paints.push({ node, appearance }); } },
    MenuPlayerHost: { retainActivity: (node, hooks) => ({
      ...hooks,
      mount(slot) { slot.append(node); hooks.mount(); }
    }) }
  };
  const equipmentSource = liveGameFunctions('bagWornGear', 'equippedDetailIntent', 'registeredEquipmentActivity');
  vm.runInNewContext(equipmentSource, context);
  const activity = context.registeredEquipmentActivity();
  activity.mount({ append: node => { workspace = node; } });
  const canvas = find(workspace, node => node.tag === 'canvas');
  const button = find(workspace, node => node.dataset.gearSlot === 'weapon');
  assert.equal(canvas.attributes['aria-label'], 'Your character');
  assert.equal(button.attributes['aria-label'], 'Weapon: Empty');
  assert.equal(find(workspace, node => node.tag === 'h3').textContent, 'Worn gear');
  assert.equal(button.children.find(node => node.tag === 'em').textContent, 'Weapon');
  let stops = 0;
  const tap = {
    target: { closest: selector => selector === '[data-gear-slot]' ? button : null },
    stopPropagation() { stops++; }
  };
  const click = workspace.events.get('click');
  current = false;
  click(tap);
  assert.equal(pushed.length, 0);
  assert.equal(routed.length, 0);
  assert.equal(stops, 0);

  current = true;
  click(tap);
  assert.equal(pushed.length, 1);
  assert.equal(pushed[0].pageId, 'bag.slot');
  assert.equal(pushed[0].params.slot, 'weapon');
  assert.equal(routed.length, 0);
  assert.equal(stops, 1);

  equipment.weapon = 'hoe';
  click(tap);
  assert.equal(routed.length, 1);
  const [[intent, active]] = routed;
  assert.equal(active, entry);
  assert.equal(intent.type, 'push');
  assert.equal(intent.pageId, 'bag.item');
  assert.equal(intent.params.sourceSection, 'equipment');
  assert.deepEqual(JSON.parse(intent.params.rowId), ['equipment', 'gear', 'hoe']);
  assert.equal(pushed.length, 1);
  assert.equal(stops, 2);
  activity.resume();
  assert.equal(button.attributes['aria-label'], 'Weapon: Hoe, equipped');
  assert.equal(button.dataset.id, 'hoe');
  assert.equal(button.dataset.equipDrag, 'weapon');
  assert.equal(button.children.find(node => node.className === 'bag-worn-art').innerHTML, '<i>Hoe</i>');
  assert.equal(button.children.find(node => node.tag === 'em').textContent, 'Weapon');
  assert.deepEqual(paints.map(paint => paint.appearance), ['worn appearance', 'worn appearance']);
  assert.equal(paints[0].node, canvas);
  assert.equal(paints[1].node, canvas);
  assert.equal(find(workspace, node => node.tag === 'canvas'), canvas);
  assert.equal(find(workspace, node => node.dataset.gearSlot === 'weapon'), button);
  activity.dispose();
  assert.equal(workspace.events.size, 0);
});


test('manifest composes scoped activity providers and the session provider', () => {
  const selected = [];
  const session = {
    host: Object.freeze({ identity: () => 'session-1' }),
    selectWorld(section, entry) { selected.push([section, entry.instanceId]); return { status:'ok' }; }
  };
  const flight = { create: () => ({ id: 'activity' }) };
  const make = id => ({ create: () => ({ id }) });
  const bindings = MenuManifest.create({
    places: { providers: [] }, market: { providers: [make('farm'), make('profession')] },
    player: { host: {}, journal: make('journal'), character: make('character') },
    activity: { providers: [flight] }, session
  }, {
    MenuMarket: make('market'), MenuBag: make('bag'), MenuLedger: make('ledger'),
    MenuSession: { create(host) {
      assert.equal(host, session.host);
      return { id: 'session' };
    } }
  }).map(provider => provider.create());
  assert.deepEqual(bindings.map(binding => binding.id), ['market', 'bag', 'ledger', 'journal', 'character', 'farm', 'profession', 'activity', 'session']);
  const sessionBinding = bindings.at(-1);
  assert.equal(sessionBinding.dispatchSection('save', { pageId:'settings.saves' }), undefined);
  assert.equal(sessionBinding.dispatchSection('world-2', { pageId:'start.world', instanceId:7 }).status, 'ok');
  assert.deepEqual(selected, [['world-2', 7]]);
});


test('package order keeps menu definitions behind their runtime dependencies', () => {
  const build = readFileSync(require.resolve('../build.js'), 'utf8');
  const entries = [...build.matchAll(/'([a-z_]+\.js)'/g)].map(match => match[1]);
  const requiredBefore = (consumer, dependencies) => {
    const after = entries.indexOf(consumer + '.js');
    assert.ok(after >= 0, consumer + ' must be packaged');
    for (const dependency of dependencies) {
      const before = entries.indexOf(dependency + '.js');
      assert.ok(before >= 0 && before < after, dependency + ' must load before ' + consumer);
    }
  };
  requiredBefore('menu_components', ['menu_inventory']);
  requiredBefore('menu_player_host', ['menu_character', 'menu_journal']);
  requiredBefore('menu_places_host', ['menu_dialogue', 'menu_guidance', 'menu_travel', 'menu_estate_storage']);
  requiredBefore('menu_activity_dojo', ['dojo']);
  requiredBefore('menu_activity_boats', ['personal_boats', 'boat_charters']);
  requiredBefore('menu_activity_fishing', ['fishing_catalog', 'fishing_records']);
  requiredBefore('menu_activity_games', ['casino', 'poker']);
  requiredBefore('menu_activity_host', ['dojo', 'dungeon', 'boats', 'fishing', 'games', 'loot', 'combat']
    .map(area => 'menu_activity_' + area));
  requiredBefore('menu_shop', ['menu_trade']);
  requiredBefore('menu_shop_host', ['menu_trade', 'menu_bank', 'menu_shop']);
  requiredBefore('menu_market_host', ['menu_shop_host', 'menu_farm', 'menu_profession']);
  requiredBefore('menu_session', ['menu_session_forms']);
  requiredBefore('menu_session_host', ['menu_session_views']);
  requiredBefore('profession_merchant_view', ['inventory_presentation', 'profession_kit_view']);
  requiredBefore('game', ['menu_manifest', 'menu_activity_host', 'menu_shop_host', 'menu_session_host',
    'menu_market_host', 'profession_merchant_view']);
  assert.match(build, /r\('menu_inventory\.css'\)/);
});
