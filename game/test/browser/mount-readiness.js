// CharacterBank.image starts a cold request and returns null until the
// sheet decodes. Join that specific load, then check the renderer's lookup.
// Never let an unavailable breed or failed decode count as a ready mount.
async function waitForMountSheet(page, breed) {
  await page.evaluate(async id => {
    const key = 'horses/stride-' + (id || 'highwatch-black') + '.webp';
    const sheet = MountView.preload(false, id) || await CharacterBank.load(key);
    if (!sheet || sheet !== MountView.preload(false, id)) throw Error('Mount sheet unavailable: ' + key);
    await sheet.decode();
    if (!sheet.naturalWidth || !sheet.naturalHeight) throw Error('Empty mount sheet: ' + key);
  }, breed);
}

module.exports = { waitForMountSheet };
