'use strict';
const assert=require('node:assert/strict');
const {checkpoint}=require('./player.cjs');

module.exports=async function townWorkScene(ctx,path,result){
  const canvas=ctx.page.locator('#enc .town-work-scene[data-settled=true]');
  await canvas.waitFor();
  const frame=await canvas.evaluate(c=>{
    const {width,height,top,bottom}=c.getBoundingClientRect();
    const {data}=c.getContext('2d').getImageData(0,0,c.width,c.height);
    return {
      route:c.dataset.work,result:c.dataset.result,colors:new Set(new Uint32Array(data.buffer)).size,
      width,height,inView:top>=0 && bottom<=document.querySelector('#enc .q-foot').getBoundingClientRect().top
    };
  });
  assert.equal(frame.route,path);
  assert.equal(frame.result,result);
  assert(frame.width>250&&frame.height>90&&frame.inView&&frame.colors>200,JSON.stringify(frame));
  await checkpoint(ctx,'town-'+path+'-'+result);
};
