const {test,expect}=require('@playwright/test');
const {drivePath}=require('./movement');
const {observeErrors}=require('./flow');

test('regional architect shops have native doors, interior vendors and chart approaches',async({page})=>{
  test.setTimeout(180000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  for(let r=1;r<=8;r++){
    const site=await frame.evaluate(r=>{
      const {world:m}=Scene.debug(),b=m.blds.find(b=>b.plan?.id==='architect-'+r),d=b.plan.doors[0];
      const vendors=m.ents.filter(e=>e.kind==='architect'&&e.r===r);
      if(vendors.length!==1)throw Error('Expected one architect in region '+r);
      const e=vendors[0],place=m.cartography.named.get('service:'+r+':architect');
      const world=p=>[b.x+p.x,b.y+p.y];
      const inside=world(d.inside),start={x:inside[0],y:inside[1],steps:[]};
      const q=[start],seen=new Set([start.x+','+start.y]);let found;
      for(let k=0;k<q.length;k++){
        const {x,y,steps}=q[k];
        if(Math.abs(x-e.x)+Math.abs(y-e.y)===1){found=steps;break;}
        for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
          const nx=x+dx,ny=y+dy,id=nx+','+ny,i=ny*m.w+nx;
          if(!Buildings.walkable(b.plan,nx-b.x,ny-b.y)||m.solid[i]||m.occ.has(i)||seen.has(id))continue;
          seen.add(id);q.push({x:nx,y:ny,steps:[...steps,[nx,ny]]});
        }
      }
      if(!found||e.venueId!==b.plan.id)throw Error('Architect counter has no path in region '+r);
      Scene.hop(...world(d.outside));
      return {outside:world(d.outside),marker:place?.at,door:world(d),inside,path:found,name:e.name};
    },r);
    expect(site.marker).toEqual(site.outside);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    await drivePath(frame,[site.door,site.inside,...site.path],false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(site.path.at(-1)||site.inside);
    const tap=await frame.evaluate(r=>{
      const {zoom}=Scene.debug(),e=Scene.find(e=>e.kind==='architect'&&e.r===r);
      const [x,y]=Scene.projectGround(e.fx+.5,e.fy+.5);
      return {x,y:y-8*zoom};
    },r);
    await frame.locator('#stage').click({position:tap});
    await expect(frame.locator('[data-a=quoteestate]')).toHaveCount(r===8?5:4);
    await frame.locator('[data-a=closesheet]').first().click();
  }
  expect(errors).toEqual([]);
});
