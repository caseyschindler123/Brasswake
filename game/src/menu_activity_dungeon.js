/* Dungeon notices and actions projected from the live floor. */
const MenuActivityDungeon = (() => {
  const mapTouches = new WeakMap();
  const pages = [
    { id:'dungeon.record', title:'Dungeon record', family:'activity', workspace:true, entryPoints:['dlore'],
      states:['ready', 'repair', 'complete'], fixtures:['dungeon.docket', 'dungeon.record'],
      actions:[{ id:'dungeon.submitRecord', label:'Run query', role:'primary', command:'dungeon.submitRecord' }] },
    { id: 'dungeon.entrance', title: 'Dungeon entrance', family: 'directory', entryPoints: ['stairs'],
      states: ['ready', 'starter', 'shortcuts'], fixtures: ['dungeon.entrance'],
      actions: [{ id: 'dungeon.enter', label: 'Enter dungeon', role: 'primary', command: 'dungeon.enter' }] },
    { id: 'dungeon.map', title: 'Dungeon map', family: 'activity', workspace: true, entryPoints: ['dungeon.minimap'],
      states: ['explored', 'waypoint'], fixtures: ['dungeon.map'],
      actions: [
        { id: 'dungeon.mapClear', label: 'Clear waypoint', role: 'secondary', command: 'dungeon.mapClear' },
        { id: 'dungeon.mapReturn', label: 'Return to dungeon', role: 'primary', command: 'dungeon.mapReturn' }
      ] },
    { id: 'dungeon.reward', title: 'Chest', family: 'inventory', entryPoints: ['dcache.reward', 'chest'],
      states: ['locked', 'collected', 'dye'], fixtures: ['dungeon.chest.locked', 'dungeon.chest.dye'],
      actions: [{ id: 'dungeon.takeDye', label: 'Take dye', role: 'primary', command: 'dungeon.takeDye' }] },
    { id: 'dungeon.exit', title: 'Leave dungeon', family: 'activity', entryPoints: ['exit', 'dungeon.exit'],
      states: ['ready', 'blocked'], fixtures: ['dungeon.exit'],
      actions: [{ id: 'dungeon.leave', label: 'Leave dungeon', role: 'destructive', command: 'dungeon.leave' }] },
    { id: 'dungeon.interaction', title: 'Dungeon', family: 'directory', entryPoints: ['dreturn', 'dlever', 'dgate', 'dsecret', 'dlore', 'ltable'],
      states: ['ready', 'locked', 'open', 'blocked'], fixtures: ['dungeon.return', 'dungeon.gate'],
      actions: [
        { id: 'dungeon.return', label: 'Return', role: 'primary', command: 'dungeon.return' },
        { id: 'dungeon.open', label: 'Open passage', role: 'primary', command: 'dungeon.open' }
      ] },
    { id: 'dungeon.cache', title: 'Cache', family: 'inventory', entryPoints: ['dcache'],
      states: ['ready', 'locked', 'empty', 'blocked'], fixtures: ['dungeon.locked'],
      actions: [{ id: 'dungeon.pickLock', label: 'Try the lock', role: 'primary', command: 'dungeon.pickLock' }] }
  ];
  const mapKinds = new Set(['dtravel', 'dcache', 'chest', 'ltable', 'keeper', 'dlever', 'dsecret']);

  function mapSites(chart) {
    const discovered = (x, y) => chart.discovered[y * chart.w + x];
    const sites = chart.ents.filter(entity => !entity.hidden && !entity.dead && entity.kind !== 'corpse' &&
      discovered(entity.x, entity.y) && (mapKinds.has(entity.kind) || entity.lieutenant))
      .map(entity => ({ id: entity.id, name: entity.name, kind: entity.lieutenant ? 'lieutenant' : entity.kind,
        r: chart.r, x: entity.x, y: entity.y, entity }));
    for (const [index, room] of chart.layout.rooms.entries()) {
      if (discovered(room.cx, room.cy)) sites.push({ id: 'room-' + index, name: room.name, kind: 'room',
        r: chart.r, x: room.cx, y: room.cy });
    }
    return sites.sort((a, b) => a.name.localeCompare(b.name));
  }

  function mapPoint(chart, x, y) {
    const k = chart.layout.diagonal ? Math.SQRT1_2 : 1;
    const tilt = chart.layout.diagonal ? k : 0;
    const left = tilt * chart.h;
    const width = k * chart.w + left;
    const height = tilt * chart.w + k * chart.h;
    return { x: (k * (x + .5) - tilt * (y + .5) + left) / width,
      y: (tilt * (x + .5) + k * (y + .5)) / height, width, height, left, k, tilt };
  }

  function readMap({ contextId, chart, definition, objective, danger }) {
    if (contextId == null || !chart) return null;
    return {
      contextId, title: chart.layout.name, workspaceId: contextId,
      details: [definition.name + ' · Floor ' + (chart.f + 1) + ' of ' + definition.floors.length,
        danger?.circle, danger?.mastery, objective].filter(Boolean).join('\n'),
      actions: [
        ...(chart.chartWaypoint ? [{ id: 'dungeon.mapClear', revision: chart.chartWaypoint.id,
          label: 'Clear waypoint · ' + chart.chartWaypoint.name }] : []),
        { id: 'dungeon.mapReturn', revision: chart.f }
      ]
    };
  }

  function mapWorkspace(id, { chart, definition, progress, exit }, at, choose, live = () => true) {
    let root, syncWaypoint, active = false;
    return {
      id: 'dungeon.map:' + id,
      mount(slot) {
        const document = slot.ownerDocument;
        root = document.createElement('section');
        Object.assign(root.style, { display: 'grid', gap: '8px', minInlineSize: '0' });
        root.className = 'dungeon-map-workspace';
        const content = document.createElement('div');
        Object.assign(content.style, { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'start' });
        const viewport = document.createElement('div');
        const map = document.createElement('figure');
        const image = document.createElement('img');
        const transform = mapPoint(chart, 0, 0);
        viewport.setAttribute('role', 'region');
        viewport.setAttribute('aria-label', 'Dungeon chart');
        viewport.tabIndex = 0;
        Object.assign(viewport.style, { flex: '1 1 22rem', minInlineSize: '0', overflow: 'auto',
          maxBlockSize: 'min(48dvh, 32rem)' });
        map.className = 'dungeon-map';
        map.style.position = 'relative';
        map.style.aspectRatio = transform.width + ' / ' + transform.height;
        map.style.margin = '0 auto';
        image.alt = 'Explored passages on this dungeon floor';
        image.src = chart.mini.toDataURL();
        image.draggable = false;
        Object.assign(image.style, { position: 'absolute', left: 100 * transform.left / transform.width + '%',
          top: '0', width: 100 * chart.w / transform.width + '%', height: 100 * chart.h / transform.height + '%',
          transformOrigin: '0 0',
          transform: 'matrix(' + [transform.k, transform.tilt, -transform.tilt, transform.k, 0, 0].join(',') + ')' });
        map.append(image);
        const position = (node, x, y) => {
          const point = mapPoint(chart, x, y);
          Object.assign(node.style, { position: 'absolute', left: 100 * point.x + '%',
            top: 100 * point.y + '%', transform: 'translate(-50%,-50%)' });
        };
        const player = document.createElement('span');
        player.textContent = '●';
        player.setAttribute('role', 'img');
        player.setAttribute('aria-label', 'You are here');
        Object.assign(player.style, { color: '#fff', textShadow: '0 0 3px #111', pointerEvents: 'none',
          zIndex: '1' });
        position(player, at[0], at[1]);
        map.append(player);
        const list = document.createElement('ul');
        list.setAttribute('role', 'list');
        list.setAttribute('aria-label', 'Map landmarks');
        Object.assign(list.style, { flex: '1 1 14rem', minInlineSize: '0', display: 'grid',
          margin: '0', padding: '0', gap: '4px', listStyle: 'none' });
        const landmarks = mapSites(chart).map(site => {
          const marker = document.createElement('span');
          const entry = document.createElement('button');
          const key = document.createElement('span');
          const li = document.createElement('li');
          key.textContent = '◇';
          marker.setAttribute('aria-hidden', 'true');
          key.setAttribute('aria-hidden', 'true');
          marker.dataset.dungeonLandmark = site.id;
          Object.assign(marker.style, { borderRadius: '50%', border: '1px solid #253340', pointerEvents: 'none' });
          position(marker, site.x, site.y);
          map.append(marker);
          entry.type = 'button';
          entry.className = 'menu-ui-button';
          const label=site.id===exit?'Nearest exit · '+site.name:site.name;
          if (site.id===exit) marker.textContent='↗';
          entry.setAttribute('aria-label', label);
          Object.assign(entry.style, { display: 'flex', alignItems: 'center', gap: '8px',
            minBlockSize: '44px', inlineSize: '100%', paddingInline: '10px', textAlign: 'start' });
          key.style.minInlineSize = '1.25rem';
          entry.append(key, label);
          entry.addEventListener('click', () => markWaypoint(choose(site.id)));
          li.append(entry);
          list.append(li);
          return { site, marker, entry, key };
        });
        function markWaypoint(active) {
          for (const {site, marker, entry, key} of landmarks) {
            const selected = site.id === active;
            entry.setAttribute('aria-pressed', String(selected));
            marker.dataset.selected = String(selected);
            marker.style.inlineSize = marker.style.blockSize = selected ? '11px' : '5px';
            marker.style.background = selected ? '#f4d782' : '#f3dfb6';
            key.textContent = selected ? '◆' : '◇';
            marker.style.zIndex = selected ? '2' : '';
            entry.style.backgroundColor = selected ? '#f1d7a4' : '';
          }
        }
        const surface = root;
        const controls = new Set(landmarks.map(({entry}) => entry));
        active = true;
        mapTouches.set(surface, () => {
          if (!active || !surface.isConnected || !live()) return null;
          const waypoint = chart.chartWaypoint;
          return {
            surface, identity: waypoint ?? surface, input: 'native',
            replayTouchControl: (_entry, button) => active && live() &&
              chart.chartWaypoint === waypoint && controls.has(button) && surface.contains(button) &&
              !button.disabled && !button.closest('[hidden], [inert], [aria-disabled="true"]')
          };
        });
        syncWaypoint = () => markWaypoint(chart.chartWaypoint?.id);
        syncWaypoint();
        const label = document.createElement('label');
        const zoom = document.createElement('input');
        label.textContent = 'Map zoom';
        Object.assign(label.style, { display: 'flex', alignItems: 'center', gap: '10px' });
        zoom.type = 'range';
        zoom.min = '100';
        zoom.max = '400';
        zoom.value = '100';
        Object.assign(zoom.style, { flex: '1 1 auto', minInlineSize: '44px', minBlockSize: '44px', margin: '0' });
        const resizeMap = () => {
          const scale = transform.width / transform.height * Number(zoom.value) / 100;
          const fittedWidth = 'clamp(' + 176 * scale + 'px, ' + 46 * scale + 'dvh, ' + 480 * scale + 'px)';
          map.style.width = 'min(' + zoom.value + '%, ' + fittedWidth + ')';
        };
        zoom.addEventListener('input', resizeMap);
        resizeMap();
        label.append(zoom);
        viewport.append(map);
        content.append(viewport);
        if (landmarks.length) content.append(list);
        const floors = document.createElement('ol');
        floors.setAttribute('aria-label', 'Dungeon floors');
        Object.assign(floors.style, { margin: '0', paddingInlineStart: '1.4rem' });
        for (const [index, floor] of definition.floors.entries()) {
          const item = document.createElement('li');
          const here = index === chart.f;
          const status = here ? 'You are here' : progress.seen[index] ? 'Visited' : 'Unexplored';
          item.textContent = floor.name + ' · ' + status + (progress.seals[index] ? ' · seal recovered' : '');
          if (here) item.setAttribute('aria-current', 'location');
          floors.append(item);
        }
        root.append(label, content, floors);
        slot.append(root);
      },
      suspend() { active = false; },
      resume() { active = true; syncWaypoint?.(); },
      update() { syncWaypoint?.(); },
      requestExit: () => ({ status: 'allow' }),
      dispose() {
        active = false;
        if (root) mapTouches.delete(root);
        root?.remove();
      }
    };
  }

  return { pages, mapSites, mapPoint, readMap, mapWorkspace, mapTouchInput: root => mapTouches.get(root)?.() };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityDungeon;
