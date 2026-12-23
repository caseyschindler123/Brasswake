'use strict';

const {expect} = require('@playwright/test');

// Exercise the real two-tap path. Never fall through to the recovery sheet's
// Take all action, and fail on a stuck item instead of looping until timeout.
async function collectSatchel(loot) {
  const selector='button[data-menu-action="loot.take"]';
  const drops=loot.locator(selector);
  await expect(loot).toHaveAttribute('data-satchel', /^[012]$/);
  // The pile stays in place. Read every center once, then check the live
  // target, revision, selection and remaining count at each real press.
  const panel=await loot.boundingBox();
  const probe=await loot.evaluateHandle((root,selector)=>{
    const presses=[];
    const box=root.getBoundingClientRect();
    const buttons=()=>Array.from(root.querySelectorAll(selector));
    const target=b=>JSON.parse(b.dataset.menuTarget).slice(0,3);
    const plan=buttons().map(b=>{
      const rect=b.getBoundingClientRect();
      const x=rect.x+rect.width/2, y=rect.y+rect.height/2;
      if(!b.contains(document.elementFromPoint(x,y))) throw Error('Unreachable drop');
      return {target:target(b),selected:b.getAttribute('aria-pressed')==='true',dx:x-box.x,dy:y-box.y};
    });
    function record(event){
      const button=event.target.closest(selector);
      if(!button || !root.contains(button))return;
      const list=buttons();
      presses.push({target:target(button),command:button.dataset.menuTarget,
        first:list[0]===button, count:list.length, pressed:button.getAttribute('aria-pressed'),
        enabled:!button.disabled && button.getAttribute('aria-disabled')!=='true'});
    }
    window.addEventListener('pointerdown',record,true);
    return {plan,bulk:root.querySelectorAll('[data-menu-action="loot.takeAll"]').length,
      finish(){window.removeEventListener('pointerdown',record,true);return presses;}};
  },selector);
  let presses;
  const expected=[];
  try {
    const {plan,bulk}=await probe.evaluate(({plan,bulk})=>({plan,bulk}));
    expect(bulk).toBe(0);
    expect(plan.length).toBeGreaterThan(0);
    const mouse=loot.page().mouse;
    for(const [i,{target,selected,dx,dy}] of plan.entries()){
      const x=panel.x+dx,y=panel.y+dy;
      const press={target,first:true,count:plan.length-i,enabled:true};
      // A preselection only survives if it is the first item taken.
      if(!i && selected)await mouse.click(x,y);
      else {
        expected.push({...press,pressed:'false'});
        await mouse.dblclick(x,y);
      }
      expected.push({...press,pressed:'true'});
    }
    await expect(drops).toHaveCount(0);
    await expect(loot).toBeHidden();
  } finally {
    presses=await probe.evaluate(p=>p.finish());
    await probe.dispose();
  }
  expect(presses.map(({command,...press})=>press)).toEqual(expected);
  for(const [i,press] of presses.entries()){
    if(press.pressed==='false')expect(presses[i+1].command).toBe(press.command);
  }
}

module.exports={collectSatchel};
