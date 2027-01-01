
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

  // The eight pockets and the loose area share the same live item keys.
  const pocketCount = 8;
  function pockets(ids, saved, initial = []) {
    const live = new Set(ids);
    const order = Array.isArray(saved) ? saved : initial;
    return Array.from({length:pocketCount}, (_,i) => live.delete(order[i]) ? order[i] : null);
  }

  function moveInBag(layout, current, key, destination, x, y) {
    const source = current.indexOf(key);
    const spot = layout.find(row => row[0] === key);
    if (source < 0 && !spot) return null;
    const next = [...current];
    if (destination == null) {
      const moved = place(spot ? layout : [...layout,[key,0,0]],key,x,y);
      if (!moved) return null;
      if (source >= 0) next[source] = null;
      return {pockets:next,layout:moved};
    }
    if (!Number.isInteger(destination) || destination < 0 || destination >= pocketCount) return null;
    const displaced = next[destination];
    if (source >= 0) next[source] = displaced;
    next[destination] = key;
    const remaining = layout.filter(row => row[0] !== key);
    if (spot && displaced) remaining.push([displaced,spot[1],spot[2]]);
    return {pockets:next,layout:remaining};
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
    for (const key of missing) {
      // Favour a legible first landing. Never displace a player-arranged pile.
      let best, clearance = -1;
      for (let attempt = 0; attempt < 24; attempt++) {
        const x = random(), y = random();
        let gap = Infinity;
        for (const [,a,b] of layout) gap = Math.min(gap, Math.max(Math.abs(a-x)*5,Math.abs(b-y)*3));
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

  // Match the Bag's fractional travel and stacking. Only manual moves need
  // saving. New goods land apart, with extra scroll room for a long outing.
  function kitLayout(ids, saved, width, height) {
    const count=ids.length, w=Math.max(44,width), h=Math.max(44,height);
    const fit=Math.max(1,Math.floor(w/54));
    const columns=Math.min(fit,Math.max(1,Math.ceil(Math.sqrt(count*w/h))));
    const lines=Math.ceil(count/columns), depth=Math.max(h,lines*56);
    const positions=new Map();
    for(let i=0;i<count;i++){
      const x=i%columns, y=Math.floor(i/columns);
      const across=Math.min(columns,count-y*columns);
      const cell=w/columns, band=depth/Math.max(1,lines);
      const shift=(n,span)=>((n*37%23)/22-.5)*Math.min(54,Math.max(0,span-44));
      const fraction=(v,max)=>Math.max(0,Math.min(1,(v-22)/Math.max(1,max-44)));
      positions.set(ids[i],[fraction((x+.5+(columns-across)/2)*cell+shift(i+3,cell),w),
        fraction((y+.5)*band+shift(i+5,band),depth)]);
    }
    if(Array.isArray(saved))for(const point of saved){
      if(!Array.isArray(point))continue;
      const [id,x,y]=point;
      if([x,y].every(n=>Number.isFinite(n)&&n>=0&&n<=1)&&positions.delete(id))positions.set(id,[x,y]);
    }
    return {depth,points:[...positions].map(([id,[x,y]])=>[id,x,y])};
  }

  const paintedBooks = new Map([
    'tome:swords','tome:axes','tome:maces','tome:fencing','tome:archery','tome:magery','tome:theft',
    'art/profession-books/fishing-waters.png','art/profession-books/herbalists-atlas.png',
    'art/profession-books/field-guide-to-creatures.png','journal','oat-bundle'
  ].map((key,index)=>[key,index]));

  // Use the authored transparent crop rather than the paper-backed guide
  // plate. A single encoded image is shared by all views of this plant.
  const plantIcons = new WeakMap();
  function fieldIcon(key) {
    if (typeof key !== 'string') return key;
    const id = key.replace(/^art\/field-guide\/(plant|fungus|fish)\.([a-z0-9-]+)\.webp$/, '$1-$2')
      .replace(/^(?:catch\/|farmGoods\/specimen:)/, '')
      .replace(/^farmGoods\/crop:/, 'plant-');
    if (id.startsWith('fish-') && typeof FishingCatalog !== 'undefined')
      return FishingCatalog.catchImage(id) || key;
    if (typeof FarmArt === 'undefined' || !/^(?:plant-|fungus-)/.test(id)) return key;
    const frame = FarmArt.render(id) || (id.startsWith('plant-') && FarmArt.render(id.slice(6)));
    if (!frame) return key;
    if (!plantIcons.has(frame)) plantIcons.set(frame, frame.toDataURL());
    return plantIcons.get(frame);
  }

  function paintKitArt(slot, key) {
    const cell = paintedBooks.get(key);
    if (cell != null) {
      if (slot.firstElementChild?.dataset?.paintedBook !== key) {
        const icon = slot.ownerDocument.createElement('span');
        icon.className = 'pack-cover';
        icon.dataset.paintedBook = key;
        icon.style.backgroundPosition = (cell % 4) * 100 / 3 + '% ' + Math.floor(cell / 4) * 50 + '%';
        slot.replaceChildren(icon);
      }
      slot.hidden = false;
      return true;
    }
    const original = key;
    key = fieldIcon(key);
    if (typeof key !== 'string' || original === key &&
        !/^art\/(?:(?:fishing\/(?:gear\/|legends\/)?|profession-books\/)[a-z0-9-]+\.png|ui\/crook\.webp|creature-sketches\/[a-z0-9-]+\.webp|field-guide\/(?:fish|plant|fungus)\.[a-z0-9-]+\.webp)$/.test(key)) return false;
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
      for (const area of frame.querySelectorAll('.menu-inventory-grid, .pack-pockets, .bag-paperdoll')) {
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
    let kitArt,kitMeter,shelf,storage;
    function meter() {
      const node=element('div','kit-meter');
      const bar=element('meter','kit-meter-bar');
      const summary=element('span','kit-meter-summary');
      const detail=element('span','kit-meter-detail');
      node.append(summary,bar,detail);
      return {node,update(gauge){
        node.hidden=!gauge;
        if(!gauge)return;
        summary.textContent=gauge.value+' · '+gauge.charge;
        detail.textContent=gauge.details;
        bar.max=gauge.max;
        bar.low=gauge.max*.75;
        bar.high=gauge.max*.99999;
        bar.optimum=0;
        bar.value=Math.min(gauge.max,gauge.used);
        bar.setAttribute('aria-label','Storage allowance · '+summary.textContent+' · '+gauge.details);
        node.title=gauge.details;
      }};
    }
    function kitSource(id) {
      return ['fishing','field','alchemy','crafting','taming'].includes(id) ? 'art/ui/open-'+id+'.webp' : '';
    }
    function bankHeader(record,group) {
      const header=record.status.parentNode;
      const kit=kitSource(group.kitId);
      record.node.dataset.nested=String(!!group.nested);
      record.grid.dataset.empty=group.empty||'';
      const source=kit||'art/ui/pack-leather.webp';
      if(record.art.getAttribute('src')!==source)record.art.src=source;
      if(!record.meter){
        const control=(label,target,name)=>{
          const button=element('button','bank-organize bank-'+target);
          button.type='button';
          button.textContent=label;
          button.setAttribute('aria-label',name);
          bindSlot(button,'bank-browse',target,true);
          return button;
        };
        record.worn=control('Worn','worn','Equipped items');
        record.back=control('‹ Bag','back','Back to Bag');
        record.whole=control('Whole kit','whole','Deposit whole kit');
        header.insertBefore(record.worn,record.title);
        header.insertBefore(record.back,record.title);
        header.append(record.whole);
        record.meter=meter();
        record.node.append(record.meter.node);
        Promise.resolve(group.portrait?.()).then(src=>{
          if(!src)return;
          const image=element('img','bank-portrait');
          image.alt='';
          image.draggable=false;
          image.src=src;
          record.worn.replaceChildren(image);
        }).catch(()=>{}); // Keep the labeled Worn control if the portrait is unavailable.
      }
      record.worn.hidden=!!group.nested;
      record.tidy.hidden=!!group.nested&&!kit;
      record.back.hidden=!group.nested;
      record.whole.hidden=!kit;
      record.whole.setAttribute('aria-pressed',String(!!group.whole));
      record.meter.update(group.gauge);
    }
    let bagDivider, bagContext, bagPreview, previewName, previewDetail, shellHeading, headingHome, headingNext, capacity, afterCapacity, controls;
    const page = root.closest?.('.menu-ui-surface-inventory') ?? frame;
    let lastModel, lastRows, inspectedCell, cancelOpening;

    function dismissPreview(event) {
      if (!inspectedCell || page.hidden || page.inert) return;
      if (event.type !== 'bagdragstart' && inspectedCell.contains(event.target)) return;
      lastModel.dismissPreview?.();
      // The resize observer may run before the next shell refresh.
      lastModel = { ...lastModel, inspectedRowId: undefined, preview: undefined };
      delete inspectedCell.dataset.bagInspected;
      if (inspectedCell.dataset.bagTrackedItem == null) inspectedCell.removeAttribute('aria-description');
      inspectedCell = undefined;
      bagPreview.hidden = true;
      previewName.textContent = previewDetail.textContent = '';
    }

    function positionPreview() {
      bagPreview.hidden = !inspectedCell;
      if (!inspectedCell) return;
      const anchor = inspectedCell.getBoundingClientRect();
      const area = page.getBoundingClientRect();
      const x = anchor.left + anchor.width / 2 - area.left - page.clientLeft;
      const y = anchor.top - area.top - page.clientTop;
      const left = Math.max(0, Math.min(page.clientWidth - bagPreview.offsetWidth, x - bagPreview.offsetWidth / 2));
      bagPreview.style.left = left + 'px';
      bagPreview.style.top = Math.max(0, y - bagPreview.offsetHeight - 4) + 'px';
      bagPreview.style.setProperty('--tip-x', (x - left) + 'px');
    }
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
      if(model.layout==='kit' && kitSource(model.kitId)){
        if(!kitArt){
          kitArt=element('img','open-kit-art');
          kitArt.alt='';
          kitArt.draggable=false;
          kitMeter=meter();
          shelf=element('div','kit-shelf');
          storage=element('div','kit-storage');
          compartments.append(kitArt,shelf,storage);
          frame.append(kitMeter.node);
        }
        const src=kitSource(model.kitId);
        frame.dataset.kit=model.kitId;
        if(kitArt.getAttribute('src')!==src)kitArt.src=src;
        kitMeter.update(model.gauge);
      }
      frame.dataset.bankCounter = String(!!model.bank);
      if(model.cargo)frame.dataset.holdView=model.groups.length===1?'single':'paired';
      else delete frame.dataset.holdView;
      frame.dataset.inventoryDoll = String(Boolean(doll));
      dollRegion.hidden = model.layout !== 'bag' || !doll;
      if (model.layout === 'bag') {
        if (!bagDivider) {
          bagDivider = element('div', 'menu-inventory-bag-divider');
          bagContext = element('p', 'menu-inventory-bag-context');
          // Reuse the registered heading and its focus behavior.
          shellHeading = root.closest?.('.menu-ui-surface-inventory')
            ?.querySelector('.menu-ui-header > .menu-ui-heading');
          if (shellHeading) {
            headingHome = shellHeading.parentNode;
            headingNext = shellHeading.nextSibling;
            bagDivider.append(shellHeading);
          }
          compartments.insertBefore(bagDivider, compartments.children[0] ?? null);
          bagPreview = element('div', 'menu-inventory-preview');
          bagPreview.setAttribute('role', 'status');
          previewName = element('strong', 'menu-inventory-preview-name');
          previewDetail = element('span', 'menu-inventory-preview-detail');
          const opening = element('span', 'menu-inventory-opening');
          opening.textContent = 'Opening bag…';
          frame.append(opening);
          bagPreview.append(previewName, previewDetail);
          page.append(bagPreview);
          document.addEventListener?.('pointerdown', dismissPreview, true);
          document.addEventListener?.('click', dismissPreview, true);
          frame.addEventListener?.('bagdragstart', dismissPreview);
          bagDivider.append(bagContext);
          if (headingHome) {
            headingHome.prepend(bagDivider);
            const tidy=element('button','pack-organize');
            tidy.type='button';tidy.textContent='Organize';
            bindSlot(tidy,'bag.organize');
            compartments.append(tidy);
            capacity = headingHome.querySelector('.menu-ui-capacity');
            if (capacity) {
              afterCapacity = capacity.nextSibling;
              compartments.append(capacity);
            }
            controls = headingHome.querySelector('.menu-ui-header-actions');
            if (controls && doll) dollRegion.append(controls);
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
      inspectedCell = undefined;
      let shelfIndex=0,storageIndex=0;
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
        if (model.bank && !record.art) {
          const art = element('img','bank-art');
          art.alt = '';
          art.draggable = false;
          art.src = group.id === 'bank' ? 'art/ui/bank-box.webp' : 'art/ui/pack-leather.webp';
          record.node.insertBefore(art,record.node.firstChild);
          if(!model.cargo){
            const tidy = element('button','bank-organize');
            tidy.type='button';
            tidy.textContent='Organize';
            tidy.setAttribute('aria-label','Organize '+group.label);
            bindSlot(tidy,'bank-sort',group.id,true);
            record.status.parentNode.append(tidy);
            record.tidy = tidy;
          }
          record.art = art;
        }
        if(model.bank && !model.cargo && group.id==='bag')bankHeader(record,group);
        if(model.layout==='kit' && ['catch','supplies'].includes(group.id))
          record.grid.dataset.empty=group.rowIds.length?'':'Empty';
        if (loose && !record.pockets) {
          const strip = element('div','pack-pockets');
          strip.setAttribute('role','group');
          strip.setAttribute('aria-label','Top pockets');
          record.pockets = Array.from({length:pocketCount},(_,i)=>{
            const pocket = element('div','pack-pocket');
            pocket.dataset.bagPocket = String(i);
            strip.append(pocket);
            return pocket;
          });
          record.node.insertBefore(strip,record.grid);
        }
        let gridPosition=0, gearPosition=0, layout=group.positions ?? model.positions ?? [];
        const gear=group.loose?new Set(group.gear):null;
        if(group.loose||record.floor)record.grid.classList.toggle('kit-well',!!group.loose);
        if(group.loose){
          if(!record.floor){
            record.rack=element('div','kit-rack');
            record.floor=element('div','kit-contents');
            record.grid.append(record.rack,record.floor);
          }
          record.rack.hidden=!gear.size;
          record.floor.dataset.kitLayout=model.cargo?group.layoutId:model.bank?'bank-'+group.kitId:model.kitId;
          const ids=group.rowIds.filter(id=>!gear.has(id));
          record.grid.classList.toggle('kit-crowded',ids.length>8);
          const gutter=parseFloat(document.defaultView?.getComputedStyle(record.grid).paddingInlineEnd)||0;
          const placed=kitLayout(ids,group.placement??model.placement,record.grid.clientWidth-gutter,
            record.grid.clientHeight-(gear.size?48:0));
          layout=placed.points;
          record.floor.style.height=placed.depth+'px';
          record.floor.dataset.empty=ids.length?'':record.grid.dataset.empty||'';
        }else if(record.floor){
          record.floor.remove();
          record.rack.remove();
          record.floor=record.rack=null;
        }
        const positions = (loose || group.loose || model.bank) && new Map(layout.map(([id,x,y],z) => [id,{x,y,z}]));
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
            if(group.id==='bait')node.dataset.chooseBait=String(!row.selected);
            if(row.fieldLeaf)node.dataset.fieldLeaf=row.fieldLeaf;
            else delete node.dataset.fieldLeaf;
            const spot = positions && positions.get(row.id);
            if (spot) {
              node.style.left = 'calc(' + (100 * spot.x) + '% - ' + (44 * spot.x) + 'px)';
              node.style.top = 'calc(' + (100 * spot.y) + '% - ' + (44 * spot.y) + 'px)';
              node.style.zIndex = spot.z + 1;
            }else if(model.bank)node.style.left=node.style.top=node.style.zIndex='';
            if (model.layout === 'bag' && row.id === model.inspectedRowId) {
              node.dataset.bagInspected = '';
              inspectedCell = node;
            } else delete node.dataset.bagInspected;
            if (row.id === trackedRowId && group.id === 'items') {
              node.dataset.bagTrackedItem = '';
              node.setAttribute('aria-description', 'Tracked objective item');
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
              [row.label, row.kitWeight && 'Bag +'+row.kitWeight, quantity != null ? 'Quantity ' + quantity : row.count,
                selectedQuantity != null ? 'Selected ' + selectedQuantity :
                  row.selected ? 'Equipped' : null, row.reason]
                .filter(Boolean).join(' · '));
            if (row.selected != null) node.setAttribute('aria-pressed', String(row.selected));
            else node.removeAttribute('aria-pressed');
            const showCount = quantity > 1 || row.icon === 'gold' && quantity != null;
            count.textContent = row.slotLabel || row.kitWeight || (showCount ? String(model.bank ? quantity : selectedQuantity ?? quantity) : '');
            count.hidden = !showCount && !row.kitWeight && !row.slotLabel;
            if (row.packKind) {
              node.dataset.packKind=row.packKind;
              node.dataset.packId=row.packId;
              if (row.packKind === 'tome') paintKitArt(art,'tome:'+row.packId);
              else {
                const index=['fishing','field','alchemy','crafting','taming'].indexOf(row.packId);
                art.classList.add('pack-art');
                art.style.backgroundPosition=(index%3)*50+'% '+(index>2?100:0)+'%';
              }
            } else if (paintKitArt(art, row.icon)) delete art.dataset.artKey;
            else paintArt(art, row.icon, quantity);
            bindSlot(node, action, row.id, row.enabled !== false);
          } else {
            node.setAttribute('role', 'img');
            node.setAttribute('aria-label', group.label + ' · Empty slot ' + (position + 1));
            count.hidden = true;
          }
          const pocket = loose && record.pockets[model.pockets?.indexOf(row?.id)];
          if (pocket) {
            node.style.left = node.style.top = node.style.zIndex = '';
            if (node.parentNode !== pocket) pocket.append(node);
          } else {
            const onRack=group.loose&&gear.has(row?.id);
            const parent=onRack?record.rack:record.floor??record.grid;
            const next=parent.children[onRack?gearPosition++:gridPosition++];
            if(next!==node)parent.insertBefore(node,next??null);
          }
        }
        for (const [key, cell] of record.slots) if (!slots.has(key)) {
          cell.node.remove();
          record.slots.delete(key);
        }
        if(shelf){
          const upper=!group.loose;
          const target=upper?shelf:storage;
          const next=target.children[upper?shelfIndex++:storageIndex++];
          if(next!==record.node)target.insertBefore(record.node,next??null);
          continue;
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
      if (bagPreview) positionPreview();
    }

    return { update, dispose() {
      cancelOpening?.();
      observer?.disconnect();
      groups.get('kits')?.node.remove();
      document.removeEventListener?.('pointerdown', dismissPreview, true);
      document.removeEventListener?.('click', dismissPreview, true);
      frame.removeEventListener?.('bagdragstart', dismissPreview);
      bagPreview?.remove();
      bagDivider?.remove();
      if (controls) headingHome.append(controls);
      if (capacity) headingHome.insertBefore(capacity, afterCapacity);
      if (headingHome) headingHome.insertBefore(shellHeading, headingNext);
      lastModel = lastRows = undefined;
      frame.remove();
    } };
  }

  return { mount, paintKitArt, wells, scatter, place, pockets, moveInBag, kitLayout };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuInventory;
