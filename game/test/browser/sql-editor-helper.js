'use strict';

const {expect} = require('@playwright/test');

async function expectSharedSqlEditor(menu, route) {
  await expect(menu).toHaveAttribute('data-menu-page', route);
  const editor = menu.getByRole('textbox', {name: 'SQL query', exact: true});
  const workbench = menu.locator('.sql-workbench:visible');
  await expect(workbench).toHaveCount(1);
  await expect(editor).toHaveCount(1);
  await expect(workbench.getByRole('textbox', {name: 'SQL query', exact: true})).toBeEditable();
  await expect(editor).toBeInViewport({ratio: 0.99});
  const facts = await editor.evaluate(node => {
    const rect = node.getBoundingClientRect();
    const winner = node.ownerDocument.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    const inputs = [...node.closest('[data-menu-page]').querySelectorAll(
      'textarea, input:not([type]), input[type=text], [contenteditable]:not([contenteditable=false])'
    )].filter(field => field.getClientRects().length && !field.disabled && !field.readOnly &&
      !field.closest('[inert], [hidden]') && getComputedStyle(field).visibility === 'visible');
    return {hit: node === winner || node.contains(winner), inputCount: inputs.length};
  });
  expect(facts).toEqual({hit: true, inputCount: 1});
  return editor;
}

module.exports = {expectSharedSqlEditor};
