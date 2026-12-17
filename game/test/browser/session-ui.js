const { expect } = require('@playwright/test');
const { registeredPage, closeRegisteredPage } = require('./menu-helpers');

const activeSession = page => page.locator('[data-menu-page]:visible');
const sessionPage = (page, id) => page.locator('[data-menu-page="' + id + '"]:visible');
const sessionAction = (page, id) => activeSession(page).locator('[data-menu-action="session.' + id + '"]');
const sessionField = (page, id) => activeSession(page).locator('[data-session-field="' + id + '"]');
const classChoice = (page, path) => sessionField(page, 'path').locator('[data-session-choice="' + path + '"]');
const sessionStatus = page => activeSession(page).locator('.menu-ui-workspace [role="status"]').last();
const backSession = page => activeSession(page).getByRole('button', { name: 'Back', exact: true }).click();

async function chooseCreationAppearance(page, name, path, body = '0') {
  await sessionField(page, 'name').fill(name);
  await classChoice(page, path).click();
  await sessionAction(page, 'appearance').click();
  if (body !== '0') await sessionField(page, 'body').selectOption(body);
}

async function chooseWorld(page, index) {
  const tab = sessionPage(page, 'start.world').locator('[data-menu-section="world-' + (index + 1) + '"]');
  await tab.click();
  await expect(tab).toHaveAttribute('aria-current', 'true');
}

async function openSettings(page) {
  const settings = sessionPage(page, 'settings');
  if (await settings.isVisible()) return;

  const character = registeredPage(page, 'character').or(registeredPage(page, 'character.detail'));
  if (await character.isVisible()) await closeRegisteredPage(character);

  const shortcut = page.getByRole('button', { name: 'Settings', exact: true });
  if (await shortcut.isVisible()) {
    await shortcut.click();
  } else {
    await page.getByRole('button', { name: 'Character menu', exact: true }).click();
  }
  await expect(settings).toBeVisible();
}

async function returnToCharacters(page) {
  await openSettings(page);
  await sessionAction(page, 'characters').click();
  await expect(sessionPage(page, 'start.world')).toBeVisible();
}

module.exports = {
  activeSession, sessionPage, sessionAction, sessionField, classChoice, sessionStatus, backSession,
  chooseCreationAppearance, chooseWorld, openSettings, returnToCharacters
};
