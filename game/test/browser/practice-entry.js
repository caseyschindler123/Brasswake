'use strict';
const {expect}=require('@playwright/test');

// A direct URL in a new tab may have no trusted gesture. Share the original
// entry budget with one real click, never with retry or silent continuation.
async function practiceEntry(page, target=page.locator('#practice-bar')) {
  const deadline=performance.now()+45000;
  function remaining() {
    const timeout=Math.floor(deadline-performance.now());
    if(timeout<=0)throw Error('Practice entry exceeded its 45 second deadline.');
    return {timeout};
  }
  const enable=page.locator('#startup-sound-actions').getByRole('button',{name:'Enable sound',exact:true});
  await expect(target.filter({visible:true}).or(enable)).toBeVisible(remaining());
  if(await enable.isVisible()){
    await expect(page.locator('#practice-bar')).toBeHidden(remaining());
    await enable.click(remaining());
    await expect(page.locator('#artload')).toBeHidden(remaining());
    expect(await page.evaluate(()=>Sound.state())).toBe('running');
  }
  await expect(target).toBeVisible(remaining());
}
module.exports={practiceEntry};
