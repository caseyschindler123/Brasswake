'use strict';

const {expect} = require('@playwright/test');

function attr(name, value) {
  if (typeof value !== 'string') throw new TypeError('Menu locator requires a string ' + name);
  return '[' + name + '=' + JSON.stringify(value) + ']';
}

function registeredPage(page, id) {
  return page.locator('#registered-menu ' + attr('data-menu-page', id) + ':not([hidden]):not([inert])');
}

function registeredAction(menu, id, target = '') {
  return menu.locator('button' + attr('data-menu-action', id) + attr('data-menu-target', target) + ':visible');
}

async function selectRegisteredSection(menu, id, actionId, section) {
  const button = registeredAction(menu, actionId, id);
  const picker = menu.getByRole('combobox', {name: 'Section', exact: true});
  await expect(button.or(picker)).toHaveCount(1);
  const usedPicker = await picker.isVisible();
  if (usedPicker) await picker.selectOption(id);
  else await button.click();
  if (actionId === 'character.section') {
    // Point controls can change the available width. Both representations
    // must agree after remeasurement, with exactly one exposed to the player.
    await expect(menu.locator('button' + attr('data-menu-action', actionId) + attr('data-menu-target', id)))
      .toHaveAttribute('aria-current', 'true');
    await expect(menu.locator('select[aria-label="Section"]')).toHaveValue(id);
    await expect(button.or(picker)).toHaveCount(1);
  } else if (usedPicker) await expect(picker).toHaveValue(id);
  else await expect(button).toHaveAttribute('aria-current', 'true');
  if (section) await expect(section).toBeVisible();
}

async function closeRegisteredPage(menu) {
  await menu.getByRole('button', {name: 'Close', exact: true}).click();
  await expect(menu).toHaveCount(0);
}

async function advanceDialogueUntil(panel, target, next, press, maxPassages) {
  const passage = panel.getByRole('button', {name:'Conversation text', exact:true});
  const ready = target.or(next).filter({visible:true}).first();
  const finish = panel.getByRole('button', {name:'Finish conversation', exact:true});
  for (let advanced = 0; advanced <= maxPassages; advanced++) {
    await expect(panel).toBeVisible();
    await expect.poll(async () => {
      if (await finish.isVisible() && await target.isVisible()) return true;
      return passage.evaluateAll(nodes => nodes.every(node => {
        const normalize = text => text?.replace(/\s+/g, ' ').trim();
        return normalize(node.textContent) === normalize(node.getAttribute('aria-description'));
      }));
    }, {timeout:15000}).toBe(true);
    if (advanced === maxPassages) break;
    await ready.waitFor({state:'visible'});
    if (await target.isVisible()) return;

    const [control] = await next.filter({visible:true}).elementHandles();
    if (!control) break;
    try {
      await press(control);
    } catch (error) {
      if (!/not attached to the DOM/.test(error.message) || !(await target.isVisible()) ||
          await control.evaluate(node => node.isConnected)) throw error;
      return;
    } finally {
      await control.dispose();
    }
  }
  await expect(target).toBeVisible();
}

// A callout invites direct contact. Plain names select, then interact.
async function useWorldName(control, touch=false, timeout=10000) {
  const press=()=>touch?control.tap({timeout}):control.click({timeout});
  const needsSelection=await control.evaluate(el=>el.matches('.npc-nameplate[aria-pressed="false"]:not(.dojo-call)'),undefined,{timeout});
  if(needsSelection){
    await press();
    await expect(control).toHaveAttribute('aria-pressed','true',{timeout});
  }
  await press();
}

async function useActorName(frame, target, touch) {
  const index = await frame.waitForFunction(({kind,name,x,y}) => {
    const {viewSettled,cam,zoom} = Scene.debug();
    if (!viewSettled) return false;
    const body = Scene.ents().find(e => e.kind === kind && e.x === x && e.y === y)?.rendered;
    if (!body) return false;
    // Two Bankers can be visible at once. Match the label to the intended actor's head.
    const names = Array.from(document.querySelectorAll('#npc-nameplates button'))
      .filter(button => button.getAttribute('aria-label') === name);
    const plate = names.findIndex(button =>
      Math.abs(parseFloat(button.style.left) - (body.headX-cam.x)*zoom) <= 3 &&
      Math.abs(parseFloat(button.style.top) - ((body.headY??body.topY)-cam.y)*zoom) <= 3);
    return plate < 0 ? false : {plate};
  }, target);
  const {plate} = await index.jsonValue();
  await index.dispose();
  const nameplate = frame.locator('#npc-nameplates button')
    .and(frame.getByRole('button',{name:target.name,exact:true})).nth(plate);
  await useWorldName(nameplate, touch, 15000);
}

module.exports = {useActorName, useWorldName, registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage, advanceDialogueUntil};
