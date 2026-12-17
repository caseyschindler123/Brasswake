// Read the active atlas so estate and visual cases select real terrain after a map revision.
async function installEstateSiteFixture(page) {
  await page.addInitScript(() => {
    window.estateFixtureSites = function* (region, radius=230, step=3) {
      const [cx,cy]=Scene.towns()[region],{world}=Scene.debug();
      for(let distance=24;distance<=radius;distance+=step){
        for(let offset=-distance;offset<=distance;offset+=step){
          for(const [x,y] of [[cx+offset,cy-distance],[cx+offset,cy+distance],
            [cx-distance,cy+offset],[cx+distance,cy+offset]]){
            if(x<8||y<8||x>=world.w-20||y>=world.h-20||Geography.inTown(x,y,4))continue;
            const i=y*world.w+x;
            if(world.t[i]<=1&&world.seen[i]&&Scene.estateRegion(x,y)===region)yield [x,y];
          }
        }
      }
    };
  });
}
const deedBag = frame => frame.locator('[data-menu-page="bag.items"]:visible:not([inert])');
const closeDeedBag = frame => deedBag(frame).getByRole('button', { name: 'Close', exact: true }).click();
const estatePreview = frame => frame.locator('[data-menu-page="estate.placement"]:visible');
const confirmEstatePreview = frame => estatePreview(frame).locator('[data-menu-action="estate-place"]');

async function openOwnedDeed(frame, uid) {
  if (typeof uid !== 'string' || !uid) throw Error('A saved deed UID is required');
  const action = (page, id, target) => page.locator(
    'button[data-menu-action=' + JSON.stringify(id) + '][data-menu-target=' + JSON.stringify(target) + ']'
  );
  await action(deedBag(frame), 'bag.inspect', JSON.stringify(['items', 'deed', uid])).click();
  const deed = frame.locator('[data-menu-page="estate.deed"]:visible:not([inert])');
  await action(deed, 'preview-deed', uid).click();
}

async function cancelEstatePreview(frame) {
  await estatePreview(frame).getByRole('button', { name: 'Close', exact: true }).click();
  await frame.getByRole('alertdialog').getByRole('button', { name: 'Leave', exact: true }).click();
}

module.exports={installEstateSiteFixture, estatePreview, confirmEstatePreview, openOwnedDeed, closeDeedBag, cancelEstatePreview};
