'use strict';

const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const {runInNewContext} = require('node:vm');
const Inventory = require('../src/inventory_presentation');

test('slot grids share bag styling and keep taken chest slots in position', () => {
  const item = {
    name: 'Woven <coat>', rarity: 'rare', iconHTML: '<i class="coat"></i>',
    command: {action: 'inspectlootgear', data: {i: 0}}, key: 'loot-0',
    detailsHTML: '<span id="weight-0">1.2 lb</span>', descriptionId: 'weight-0'
  };
  const chest = Inventory.slotGrid([item, {empty: true}], {chest: true, label: 'Loot chest'});
  assert.match(chest, /class="lb-grid" role="group" aria-label="Loot chest"/);
  assert.match(chest, /class="lb-cell rar-rare" data-a="inspectlootgear" data-i="0" data-inventory-key="loot-0"/);
  assert.match(chest, /aria-label="Woven &lt;coat&gt;" aria-describedby="weight-0"/);
  assert.match(chest, /<span class="lb-cell gone" aria-hidden="true"><\/span>/);
  assert.match(Inventory.slotGrid([item]), /class="grid".*class="cell rar-rare"/);
  assert.equal(Inventory.slotGrid([], {emptyText: 'No <goods>'}), '<p class="cap2">No &lt;goods&gt;</p>');
});

test('compact inventory rows use direct item commands and a chooser for a stack', () => {
  const list = Inventory.compactList([
    {name: 'Coat', actionLabel: 'Take', command: {action: 'btake', data: {id: 'coat'}}},
    {
      name: 'Salt Crystals', quantity: 7, actionLabel: 'Unload',
      quantityInput: {label: 'Quantity of crystals', max: 7, value: 3},
      command: {action: 'boatcargo', data: {id: 'salt', revision: 0, sale: 'no'}}
    }
  ], {label: 'Hold contents'});
  assert.match(list, /class="goods" aria-label="Hold contents"/);
  assert.match(list, /data-a="btake" data-id="coat" data-inventory-key="coat" aria-label="Take Coat"/);
  const rows = list.split('</li>');
  assert.doesNotMatch(rows[0], /<input/);
  assert.match(rows[1], /×7/);
  assert.match(rows[1], /<label>Quantity of crystals <input type="number" min="1" max="7" step="1" value="3" inputmode="numeric">/);
  assert.match(rows[1], /data-a="boatcargo" data-id="salt" data-revision="0" data-sale="no"/);
  assert.equal((list.match(/<input/g) || []).length, 1);
});

test('quantity chooser retains caller IDs and omits controls for empty stock', () => {
  const html = Inventory.quantityChooser({id: 'farm-quantity', label: 'Units of oats', max: 4, value: 9});
  assert.match(html, /<label>Units of oats <input id="farm-quantity"[^>]*max="4"[^>]*value="1"/);
  assert.doesNotMatch(html, /<button/);
  assert.equal(Inventory.quantityChooser({label: 'Units', max: 0}), '');
});

test('merchant rows retain names, coin prices, selection, focus keys and unavailability', () => {
  const html = Inventory.merchantRows([
    {
      name: 'Oats & seeds', iconHTML: '<i class="oats"></i>', actionLabel: 'Inspect',
      price: {html: '<i class="coin"></i> 5', label: '5 gold'}, selected: true,
      command: {action: 'merchantinspect', data: {id: 'literal" id', 'bad key': 'no', a: 'ignore'}}
    },
    {
      name: 'Healing Draught', price: {label: '8 gold'}, disabled: true,
      reason: 'Requires <8> gold', command: {action: 'sellpick', data: {id: 'draught'}}
    }
  ]);
  assert.match(html, /class="merchant-products"/);
  assert.match(html, /class="merchant-product" data-a="merchantinspect" data-id="literal&quot; id"/);
  assert.match(html, /data-inventory-key="literal&quot; id" aria-label="Inspect Oats &amp; seeds, 5 gold" aria-pressed="true"/);
  assert.match(html, /<i class="coin"><\/i> 5/);
  assert.match(html, /aria-label="Healing Draught, 8 gold, Requires &lt;8&gt; gold" disabled/);
  assert.match(html, /<small class="inventory-reason">Requires &lt;8&gt; gold<\/small>/);
  assert.doesNotMatch(html, /bad key|data-a="ignore"/);
});

test('inventory presentation loads in the native concatenated browser script', () => {
  const src = readFileSync(join(__dirname, '../src/inventory_presentation.js'), 'utf8');
  assert.equal(runInNewContext(src + "\nInventoryPresentation.merchantRows([], {})"), '');
});

test('the last cargo unit retains an enabled transfer command and a one-unit input', () => {
  const html = Inventory.compactList([{
    name: 'Salt Crystals', quantity: 1, actionLabel: 'Unload',
    quantityInput: {label: 'Quantity of crystals', max: 1, value: 1},
    command: {action: 'boatcargo', data: {id: 'salt', revision: 4}}
  }]);
  assert.match(html, /<input [^>]*min="1"[^>]*max="1"[^>]*value="1"/);
  assert.match(html, /<button [^>]*data-a="boatcargo"[^>]*data-id="salt"[^>]*data-revision="4"[^>]*>Unload<\/button>/);
  assert.doesNotMatch(html, /\bdisabled\b/);
});

test('choosing the entire stack keeps the inclusive maximum selected', () => {
  const amount = value => Inventory.quantityChooser({max: 7, value});
  assert.match(amount(7), /<input [^>]*max="7"[^>]*value="7"/);
  assert.match(amount(8), /<input [^>]*max="7"[^>]*value="1"/);
});

test('the inventory quantity row wraps the labelled numeric input', () => {
  const html = Inventory.quantityChooser({label: 'Oats', max: 2});
  const wrapper = html.match(/^<div class="([^"]+)"><label>Oats <input [^>]*type="number"[^>]*><\/label><\/div>$/);
  assert.ok(wrapper, 'The label and number input must be inside the same container');
  const classes = wrapper[1].split(/\s+/);
  assert.ok(classes.includes('row'));
  assert.ok(classes.includes('inventory-quantity'));
});
