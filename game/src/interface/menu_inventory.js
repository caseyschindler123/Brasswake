
/* Bag and profession well renderer. Shell still owns actions, frame lifecycle and art. */
const MenuInventory = (() => {
  function wells(group, visible = 0) {
    const rows = group.rowIds ?? [];
    const desired = group.fillVisible
      ? rows.length + Math.min(group.emptyLimit ?? Infinity, Math.max(0, visible - rows.length)) : 0;
    const total = Math.max(rows.length, group.capacity?.max ?? group.emptyWells ?? 0, desired);
    return Array.from({ length: total }, (_, index) => rows[index] == null
      ? { key: 'empty:' + index } : { key: 'row:' + rows[index], rowId: rows[index] });
  }

  // Coordinates are fractions of the available travel, independent of screen size.
  // Array order is also the stacking order. Only a deliberate move reorders a pile.
  function scatter(ids, saved, random = Math.random) {
    const missing = new Set(ids);
    const layout = [];
    if (Array.isArray(saved)) for (const spot of saved) {
      if (!Array.isArray(spot) || spot.length !== 3) continue;
      const [key, x, y] = spot;
      if ([x,y].every(v => Number.isFinite(v) && v >= 0 && v <= 1) && missing.delete(key))
        layout.push([key,x,y]);
    }
    const depth = Math.max(3, Math.ceil(ids.length/4));
    for (const key of missing) {
      // Favour a legible first landing. Never displace a player-arranged pile.
      let best, clearance = -1;
      for (let attempt = 0; attempt < 24; attempt++) {
        const x = random(), y = random();
        let gap = Infinity;
        for (const [,a,b] of layout) gap = Math.min(gap, Math.max(Math.abs(a-x)*5,Math.abs(b-y)*depth));
        if (gap > clearance) { best = [key,x,y]; clearance = gap; }
        if (gap >= 1) break;
      }
      layout.push(best);
    }
    return layout;
  }

  function place(layout, key, x, y) {
    if (![x,y].every(Number.isFinite) || !layout.some(spot => spot[0] === key)) return null;
    const clamp = n => Math.max(0, Math.min(1, n));
    return [...layout.filter(spot => spot[0] !== key), [key,clamp(x),clamp(y)]];
  }

  function paintKitArt(slot, key) {
    if (typeof key !== 'string' ||
        !/^art\/(?:(?:fishing\/(?:gear\/|legends\/)?|profession-books\/)[a-z0-9-]+\.png|field-guide\/(?:fish|plant|fungus)\.[a-z0-9-]+\.webp)$/.test(key)) return false;
    if (slot.firstElementChild?.getAttribute('src') !== key) {
      const image = slot.ownerDocument.createElement('img');
      image.src = key;
      image.alt = '';
      slot.replaceChildren(image);
    }
    slot.hidden = false;
    return true;
  }

  // The shell mounts worn gear after the item grid in the same turn. Wait for
  // that first composition only, without issuing another portrait request.
  function openBag(frame) {
    const win = frame.ownerDocument.defaultView;
    if (!win?.Image) return;
    frame.setAttribute('aria-busy', 'true');
    let waiting = true;
    const locked = [];
    function reveal() {
      if (!waiting) return;
      waiting = false;
      win.clearTimeout(timer);
      for (const area of locked) area.inert = false;
      frame.removeAttribute('aria-busy');
    }
    // A stalled connection must never keep the player out of the Bag.
    const timer = win.setTimeout(reveal, 1500);
    Promise.resolve().then(() => {
      if (!waiting) return;
      for (const area of frame.querySelectorAll('.menu-inventory-grid, .bag-paperdoll')) {
        if (!area.inert) {
          area.inert = true;
          locked.push(area);
        }
      }
      const pending = [];
      const canvas = frame.querySelector('#doll');
      if (canvas && typeof CharacterPortrait !== 'undefined') pending.push(CharacterPortrait.pendingDoll(canvas));
      const urls = new Set();
      for (const icon of frame.querySelectorAll('.ico')) {
        const background = icon.style.backgroundImage;
        const url = /^url\(["']?(.+?)["']?\)$/.exec(background)?.[1];
        if (url) urls.add(url);
        else if (!background && !icon.matches('.none, .dye-vial')) urls.add('art/icons.webp');
      }
      const images = Array.from(frame.querySelectorAll('img'));
      for (const url of urls) {
        const image = new win.Image();
        image.src = url;
        images.push(image);
      }
      for (const image of images) if (image.decode) pending.push(image.decode());
      return Promise.allSettled(pending);
    }).then(reveal, reveal);
    return reveal;
  }

  function mount(root, { paintArt, bindSlot, doll } = {}) {
    const document = root.ownerDocument;
    const element = (tag, className) => {
      const node = document.createElement(tag);
      node.className = className;
      return node;
    };
    const frame = element('div', 'menu-inventory');
    const dollRegion = element('div', 'menu-inventory-doll');
    const compartments = element('div', 'menu-inventory-compartments');
    const groups = new Map();
    let bagDivider, bagContext, bagPreview, previewName, previewDetail, shellHeading, headingHome, headingNext;
    let lastModel, lastRows, revealedRow, cancelOpening;
    const observer = document.defaultView?.ResizeObserver
      ? new document.defaultView.ResizeObserver(() => {
        if (lastModel) update(lastModel, lastRows);
      }) : undefined;
    frame.append(dollRegion, compartments);
    root.append(frame);
    if (doll) dollRegion.append(doll);

    function createGroup() {
      const node = element('section', 'menu-inventory-group');
      const header = element('header', 'menu-inventory-heading');
      const title = element('h3', 'menu-inventory-title');
      const status = element('span', 'menu-inventory-status');
      const grid = element('div', 'menu-inventory-grid');
      header.append(title, status);
      node.append(header, grid);
      observer?.observe(grid);
      return { node, title, status, grid, slots: new Map() };
    }

    function update(model, liveRows) {
      lastModel = model;
      lastRows = liveRows;
      frame.dataset.inventoryLayout = model.layout;
      frame.dataset.inventoryDoll = String(Boolean(doll));
      dollRegion.hidden = model.layout !== 'bag' || !doll;
      if (model.layout === 'bag') {
        if (!bagDivider) {
          bagDivider = element('div', 'menu-inventory-bag-divider');
          bagContext = element('p', 'menu-inventory-bag-context');
          // Keep the registered title node and its focus behavior when placing it below the doll.
          shellHeading = root.closest?.('.menu-ui-surface-inventory')
            ?.querySelector('.menu-ui-header > .menu-ui-heading');
          if (shellHeading) {
            headingHome = shellHeading.parentNode;
            headingNext = shellHeading.nextSibling;
            bagDivider.append(shellHeading);
          }
          compartments.insertBefore(bagDivider, compartments.children[0] ?? null);
          // Reserve the same space before and after selection so a second tap stays on target.
          bagPreview = element('div', 'menu-inventory-preview');
          bagPreview.setAttribute('role', 'status');
          previewName = element('strong', 'menu-inventory-preview-name');
          previewDetail = element('span', 'menu-inventory-preview-detail');
          const opening = element('span', 'menu-inventory-opening');
          opening.textContent = 'Opening bag…';
          bagPreview.append(opening, previewName, previewDetail);
          bagDivider.append(bagPreview, bagContext);
          if (headingHome) {
            headingHome.prepend(bagDivider);
            const tidy=element('button','pack-organize');
            tidy.type='button';tidy.textContent='Organize';
            bindSlot(tidy,'bag.organize');
            bagDivider.append(tidy);
          }
          cancelOpening = openBag(frame);
        }
        const name = model.preview?.name ?? '';
        const detail = model.preview?.detail ?? '';
        if (previewName.textContent !== name) previewName.textContent = name;
        if (previewDetail.textContent !== detail) previewDetail.textContent = detail;
        bagContext.hidden = !model.atlasHome;
        bagContext.textContent = model.atlasHome ? 'Grand Atlas · Installed at ' + model.atlasHome : '';
      }
      const rows = new Map(liveRows.map(row => [row.id, row]));
      const active = new Set();
      const trackedRowId = model.layout === 'bag' ? model.trackedRowId : undefined;
      let trackedCell;
      for (const [index, group] of model.groups.entries()) {
        active.add(group.id);
        const record = groups.get(group.id) ?? createGroup();
        groups.set(group.id, record);
        record.node.dataset.inventoryGroup = group.id;
        record.node.setAttribute('aria-label', group.label);
        record.title.textContent = group.label;
        record.status.textContent = group.capacity
          ? group.capacity.used + '/' + group.capacity.max : group.status ?? '';
        const loose = model.layout === 'bag' && group.id === 'items';
        if (loose) {
          const depth = Math.ceil(group.rowIds.length / Math.max(1,Math.floor(record.grid.clientWidth/52)));
          record.grid.style.setProperty('--bag-depth', Math.max(1,depth) * 52 + 'px');
        }
        const positions = loose && new Map((model.positions ?? []).map(([id,x,y],z) => [id,{x,y,z}]));
        const slots = new Set();
        const style = document.defaultView?.getComputedStyle(record.grid);
        const columnGap = parseFloat(style?.columnGap) || 0;
        const rowGap = parseFloat(style?.rowGap) || 0;
        const columns = Math.floor((record.grid.clientWidth + columnGap) / (44 + columnGap));
        const visibleRows = Math.floor((record.grid.clientHeight + rowGap) / (44 + rowGap));
        const fill = group.fillVisible
          ? Math.min(columns * visibleRows, (group.rowIds?.length ?? 0) + columns)
          : 0;
        for (const [position, well] of wells(group, fill).entries()) {
          const row = rows.get(well.rowId);
          if (well.rowId != null && !row) throw new TypeError('Unknown inventory row ' + well.rowId);
          slots.add(well.key);
          let cell = record.slots.get(well.key);
          if (!cell) {
            const node = element(row ? 'button' : 'div', 'menu-inventory-slot');
            if (row) node.type = 'button';
            const art = element('span', 'menu-inventory-art');
            const count = element('span', 'menu-inventory-count');
            art.setAttribute('aria-hidden', 'true');
            count.setAttribute('aria-hidden', 'true');
            node.append(art, count);
            cell = { node, art, count };
            record.slots.set(well.key, cell);
          }
          const { node, art, count } = cell;
          node.dataset.inventoryEmpty = row ? 'false' : 'true';
          node.dataset.kitUnowned = String(row?.unowned === true);
          if (row) {
            const action = row.detailsActionId ?? row.actionId;
            const quantity = typeof row.count === 'number' ? row.count : undefined;
            const selectedQuantity = model.layout === 'grid' && row.selected ? row.selectedQuantity ?? 1 : undefined;
            node.dataset.menuRow = row.id;
            const spot = loose && positions.get(row.id);
            if (spot) {
              node.style.left = 'calc(' + (100 * spot.x) + '% - ' + (44 * spot.x) + 'px)';
              node.style.top = 'calc((max(100%,var(--bag-depth)) - 44px) * ' + spot.y + ')';
              node.style.zIndex = spot.z + 1;
            }
            if (model.layout === 'bag' && row.id === model.inspectedRowId) node.dataset.bagInspected = '';
            else delete node.dataset.bagInspected;
            if (row.id === trackedRowId && group.id === 'items') {
              node.dataset.bagTrackedItem = '';
              node.setAttribute('aria-description', 'Tracked objective item');
              trackedCell = { node, grid: record.grid };
            } else {
              delete node.dataset.bagTrackedItem;
              if (model.layout === 'bag' && row.id === model.inspectedRowId)
                node.setAttribute('aria-description', 'Select again for details.');
              else node.removeAttribute('aria-description');
            }
            if (row.gearSlot) node.dataset.equipDrag = row.gearSlot;
            else delete node.dataset.equipDrag;
            if (row.instanceId) node.dataset.id = row.instanceId;
            else delete node.dataset.id;
            node.setAttribute('aria-label', row.accessibleLabel ??
              [row.label, quantity != null ? 'Quantity ' + quantity : row.count,
                selectedQuantity != null ? 'Selected ' + selectedQuantity :
                  row.selected ? 'Equipped' : null, row.reason]
                .filter(Boolean).join(' · '));
            if (row.selected != null) node.setAttribute('aria-pressed', String(row.selected));
            else node.removeAttribute('aria-pressed');
            const showCount = quantity > 1 || row.icon === 'gold' && quantity != null;
            count.textContent = showCount ? String(selectedQuantity ?? quantity) : '';
            count.hidden = !showCount;
            if (row.packKind) {
              node.dataset.packKind=row.packKind;
              node.dataset.packId=row.packId;
              const index=row.packKind==='tome'?5:['fishing','field','alchemy','crafting','taming'].indexOf(row.packId);
              art.classList.add('pack-art');
              art.style.backgroundPosition=(index%3)*50+'% '+(index>2?100:0)+'%';
              if (row.packKind==='tome') art.style.filter='hue-rotate('+Math.max(0,['swords','magery','archery','fencing','axes','maces','stealth','hiding'].indexOf(row.packId))*41+'deg)';
            } else if (paintKitArt(art, row.icon)) delete art.dataset.artKey;
            else paintArt(art, row.icon, quantity);
            bindSlot(node, action, row.id, row.enabled !== false);
          } else {
            node.setAttribute('role', 'img');
            node.setAttribute('aria-label', group.label + ' · Empty slot ' + (position + 1));
            count.hidden = true;
          }
          const next = record.grid.children[position];
          if (next !== node) record.grid.insertBefore(node, next ?? null);
        }
        for (const [key, cell] of record.slots) if (!slots.has(key)) {
          cell.node.remove();
          record.slots.delete(key);
        }
        const parent = model.layout === 'bag' && group.id === 'kits' && headingHome ? headingHome : compartments;
        const next = parent === headingHome ? parent.children[0] : compartments.children[index + (bagDivider ? 1 : 0)];
        if (next !== record.node) parent.insertBefore(record.node, next ?? null);
      }
      for (const [id, record] of groups) if (!active.has(id)) {
        observer?.unobserve(record.grid);
        record.node.remove();
        groups.delete(id);
      }
      if (!trackedCell) revealedRow = undefined;
      else if (revealedRow !== trackedRowId && trackedCell.grid.clientHeight > 0) {
        const { node, grid } = trackedCell;
        const item = node.getBoundingClientRect();
        const top = grid.getBoundingClientRect().top + grid.clientTop;
        const bottom = top + grid.clientHeight;
        // Reveal in the Bag only. Direct scrolling is immediate and leaves focus alone.
        if (item.top < top) grid.scrollTop += item.top - top;
        else if (item.bottom > bottom) grid.scrollTop += item.bottom - bottom;
        revealedRow = trackedRowId;
      }
    }

    return { update, dispose() {
      cancelOpening?.();
      observer?.disconnect();
      groups.get('kits')?.node.remove();
      bagDivider?.remove();
      if (headingHome) headingHome.insertBefore(shellHeading, headingNext);
      lastModel = lastRows = undefined;
      frame.remove();
    } };
  }

  return { mount, paintKitArt, wells, scatter, place };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuInventory;
