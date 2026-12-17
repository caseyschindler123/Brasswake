
const assert = require('node:assert/strict');
const test = require('node:test');
const MenuInventory = require('../src/menu_inventory');

test('real capacity yields stable occupied and empty wells', () => {
  const group = { rowIds: ['lure:1'], capacity: { used: 1, max: 3 } };
  assert.deepEqual(MenuInventory.wells(group), [
    { key: 'row:lure:1', rowId: 'lure:1' }, { key: 'empty:1' }, { key: 'empty:2' }
  ]);
  assert.deepEqual(MenuInventory.wells({ emptyWells: 1 }), [{ key: 'empty:0' }]);
  assert.deepEqual(MenuInventory.wells({ rowIds: ['bait:1'], emptyWells: 1 }),
    [{ key: 'row:bait:1', rowId: 'bait:1' }]);
});

test('existing overflow items remain visible after capacity normalization', () => {
  assert.equal(MenuInventory.wells({ rowIds: ['a', 'b'], capacity: { used: 2, max: 1 } }).length, 2);
});

test('visible well fill respects remaining physical gear capacity', () => {
  assert.equal(MenuInventory.wells({ rowIds: ['gear'], fillVisible: true, emptyLimit: 0 }, 12).length, 1);
  assert.equal(MenuInventory.wells({ rowIds: ['gear'], fillVisible: true, emptyLimit: 2 }, 12).length, 3);
  assert.equal(MenuInventory.wells({ rowIds: ['item'], fillVisible: true }, 12).length, 12);
});

test('Bank badge shows the selected part of a stack while art uses the available amount', () => {
  const document = { createElement: () => ({
    ownerDocument: document,
    dataset: {},
    children: [],
    attributes: {},
    append(...children) { for (const child of children) this.insertBefore(child, null); },
    insertBefore(child, next) {
      if (child.parentNode) {
        const siblings = child.parentNode.children;
        siblings.splice(siblings.indexOf(child), 1);
      }
      if (next) this.children.splice(this.children.indexOf(next), 0, child);
      else this.children.push(child);
      child.parentNode = this;
    },
    remove() { this.parentNode.children.splice(this.parentNode.children.indexOf(this),1); },
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; }
  }) };
  const root = document.createElement();
  const header = document.createElement();
  const heading = document.createElement();
  const capacity = document.createElement();
  Object.defineProperty(heading, 'nextSibling', { get: () => header.children[1] });
  header.append(heading, capacity);
  root.closest = selector => selector === '.menu-ui-surface-inventory' ? {
    querySelector: () => heading
  } : null;
  let paint;
  const renderer = MenuInventory.mount(root, {
    paintArt(_art, icon, count) { paint = [icon, count]; },
    bindSlot() {}
  });
  const row = { id: 'item', label: 'Bandages', icon: 'bandage', count: 12 };
  const update = (layout, fields) => {
    renderer.update({ layout, groups: [{ id: 'items', label: 'Items', rowIds: [row.id] }] },
      [{ ...row, ...fields }]);
    const [, compartments] = root.children[0].children;
    const [, grid] = compartments.children[layout === 'bag' ? 1 : 0].children;
    const [button] = grid.children;
    const [, badge] = button.children;
    return { count: badge.hidden ? null : badge.textContent, label: button.attributes['aria-label'] };
  };
  const selected = { selected: true, selectedQuantity: 2, accessibleLabel: 'Bandages, 2 of 12 selected' };
  assert.deepEqual(update('grid', selected), { count: '2', label: selected.accessibleLabel });
  assert.deepEqual(paint, ['bandage', 12]);
  assert.equal(update('grid', { ...selected, selectedQuantity: 1 }).count, '1');
  assert.equal(update('grid', { selected: false }).count, '12');
  assert.equal(update('grid', { ...selected, count: 1, selectedQuantity: 1 }).count, null);
  assert.equal(update('grid', { ...selected, icon: 'gold', count: 1, selectedQuantity: 1 }).count, '1');
  assert.deepEqual(header.children, [heading, capacity]);
  assert.equal(update('bag', selected).count, '12');
  const [, compartments] = root.children[0].children;
  const [divider] = compartments.children;
  assert.equal(divider.children[0], heading);
  assert.deepEqual(header.children, [capacity]);
  const model = {layout:'bag',trackedRowId:'gift',groups:[{id:'gear',label:'Gear',rowIds:['similar','gift']}]};
  const similar = {...row,id:'similar',label:'Sword'};
  const gift = {...similar,id:'gift'};
  renderer.update(model,[similar,gift]);
  const [, gear] = compartments.children;
  const [, gearGrid] = gear.children;
  const [otherButton, giftButton] = gearGrid.children;
  Object.assign(gearGrid, {clientHeight:44,clientTop:0,scrollTop:0,getBoundingClientRect:()=>({top:100})});
  giftButton.getBoundingClientRect = () => ({top:144,bottom:188});
  renderer.update(model,[similar,gift]);
  assert.equal(gearGrid.scrollTop,44);
  assert.equal(giftButton.dataset.bagTrackedItem,'');
  assert.equal(otherButton.dataset.bagTrackedItem,undefined);
  assert.equal(giftButton.attributes['aria-description'],'Tracked objective item');
  assert.equal(giftButton.attributes['aria-pressed'],undefined);
  gearGrid.scrollTop = 0;
  renderer.update(model,[similar,gift]);
  assert.equal(gearGrid.scrollTop,0);
  renderer.update({...model,trackedRowId:undefined},[similar,gift]);
  assert.equal(giftButton.dataset.bagTrackedItem,undefined);
  assert.equal(giftButton.attributes['aria-description'],undefined);
  renderer.dispose();
  assert.deepEqual(header.children, [heading, capacity]);
});
