
const {test,expect}=require('@playwright/test');
const {drivePath}=require('./movement');
const {observeErrors,screenshot}=require('./flow');

const seams=[
  {id:'aldermoot-highwatch',regions:[8,7],center:[1225,557],turns:[
    [1220,591],[1221,591],[1221,563],[1224,563],[1224,557],
    [1232,557],[1232,556],[1234,556],[1234,552],[1260,552],
  ]},
  {id:'highwatch-kell',regions:[7,6],center:[1539,762],turns:[[1539,739],[1539,786]]},
  {id:'aldermoot-kell',regions:[8,6],center:[1205,958],turns:[[1182,958],[1229,958]]},
];
const portrait={width:390,height:720},landscape={width:844,height:390};

function steps(turns){
  const path=[turns[0]];
  for(const [x,y] of turns.slice(1)){
    let [u,v]=path.at(-1);
    while(u!==x||v!==y){
      u+=Math.sign(x-u);v+=Math.sign(y-v);
      path.push([u,v]);
    }
  }
  return path;
}

function routeFacts({path,center}){
  const {world:m,movementClear,movementTile,CS}=Scene.debug();
  const index=([x,y])=>y*m.w+x;
  const obstructions=path.filter(([x,y],i)=>movementTile(x,y)||
    i>0&&!movementClear(...path[i-1],x,y));
  let edges=0, border=0;
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i], [u,v]=path[i-1];
    if(Math.floor(x/CS)!==Math.floor(u/CS)||Math.floor(y/CS)!==Math.floor(v/CS))edges++;
    if(m.reg[index(path[i])]!==m.reg[index(path[i-1])])border++;
  }
  const first=m.reg[index(path[0])],last=m.reg[index(path.at(-1))];
  return {obstructions,edges,border,first,last,mix:m.north.at(...center)};
}

function chartSamples({center,regions}){
  const {world:m,P}=Scene.debug();
  const keys={6:'kell',7:'highwatch',8:'aldermoot'};
  const [x,y]=center, find=(region)=>{
    const choices=[];
    for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){
      const u=x+dx,v=y+dy,i=v*m.w+u,climate=m.north.at(u,v);
      if(Math.hypot(dx,dy)<=11&&Math.hypot(dx,dy)>=3&&m.reg[i]===region&&m.t[i]===0&&!m.fo[i]&&
        climate[keys[region]]>.25&&climate[keys[region]]<.88)choices.push([u,v,i,climate]);
    }
    return choices.sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y))[0];
  };
  const chart=m.cartography.miniDetail;
  if(!chart)return null;
  const cm=Scene.cartographyMap(Cartography.createMask().fill(63),{},0,801);
  const liveMini=document.querySelector('#minimap canvas'), worldCtx=cm.getContext('2d'),
    localCtx=chart.image.getContext('2d'),screen=liveMini.getContext('2d');
  const rgb=(ctx,x,y)=>[...ctx.getImageData(Math.round(x),Math.round(y),1,1).data.slice(0,3)];
  const delta=(a,b)=>Math.max(...a.map((n,i)=>Math.abs(n-b[i])));
  const [a,b,c,d]=Scene.chartAxes(),ms=liveMini.width/44,det=a*d-b*c;
  const mw=Math.ceil(44*(Math.abs(d)+Math.abs(c))/det),mh=Math.ceil(44*(Math.abs(b)+a)/det);
  const midX=P.x-Math.floor(mw/2)+mw/2,midY=P.y-Math.floor(mh/2)+mh/2,mid=liveMini.width/2;
  const [left,top]=chart.bounds;
  const base=m.pal[8].g.match(/\w\w/g).map(n=>parseInt(n,16));
  return regions.map(region=>{
    const probe=find(region);
    if(!probe)return {region,missing:true};
    const [u,v,,climate]=probe;
    const sampleWorld=rgb(worldCtx,u,v);
    const expectedWorld=NorthernBiomes.tone([],base,climate,false,false).map(n=>n*.85);
    const U=u+.5-midX,V=v+.5-midY;
    const screenRgb=rgb(screen,mid+ms*(a*U+c*V),mid+ms*(b*U+d*V));
    const local=rgb(localCtx,(u+.5-left)*chart.scale-.5,(v+.5-top)*chart.scale-.5);
    const expectedLocal=NorthernBiomes.tone([],[198,201,169],climate,false,false);
    return {region,at:[u,v],world:sampleWorld,local,screen:screenRgb,
      worldError:delta(sampleWorld,expectedWorld),localError:delta(local,expectedLocal),screenError:delta(local,screenRgb)};
  });
}

test('Aldermoot seams remain walkable through viewport changes',async({page},info)=>{
  test.setTimeout(300000);
  const errors=observeErrors(page);
  await page.setViewportSize(portrait);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:85000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const coach=frame.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  for(const seam of seams){
    await page.setViewportSize(portrait);
    const path=steps(seam.turns),mid=path.findIndex(p=>p[0]===seam.center[0]&&p[1]===seam.center[1]);
    expect(mid).toBeGreaterThan(14);
    await frame.evaluate(([x,y])=>{
      Scene.hop(x,y);
      // Fix the minor fauna in place so each crossing exercises the same
      // traversable corridor and the thumb control has no combat interruption.
      for(const e of Scene.debug().world.ents)if(e.kind==='mon'&&Math.abs(e.x-x)<90&&Math.abs(e.y-y)<90){
        e.agg=0;e.wander=0;e.chase=0;e.returning=0;
      }
    },path[0]);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    const facts=await frame.evaluate(routeFacts,{path,center:seam.center});
    expect(facts.obstructions,JSON.stringify(facts)).toEqual([]);
    expect([facts.first,facts.last]).toEqual(seam.regions);
    expect(facts.edges).toBeGreaterThan(3);
    expect(facts.border).toBe(1);
    expect(Object.values(facts.mix).filter(n=>n>.2&&n<.8).length).toBeGreaterThanOrEqual(2);
    // Use the ordinary run detent on the outer approach. The two-way section
    // at the boundary stays at walking pace, including after reorientation.
    const inward=Math.max(1,mid-15);
    await drivePath(frame,path.slice(1,inward),true);
    await drivePath(frame,path.slice(inward,mid+1),false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(seam.center);
    await expect(frame.locator('#minimap canvas')).toBeVisible();
    const charts=await frame.evaluate(chartSamples,seam);
    expect(charts,JSON.stringify(charts)).toHaveLength(2);
    for(const chart of charts){
      expect(chart.missing,JSON.stringify(chart)).toBeFalsy();
      expect(chart.worldError,JSON.stringify(chart)).toBeLessThanOrEqual(2);
      expect(chart.localError,JSON.stringify(chart)).toBeLessThanOrEqual(22);
      expect(chart.screenError,JSON.stringify(chart)).toBeLessThanOrEqual(25);
    }
    await frame.evaluate(()=>Scene.debug().environmentLight(.32));
    await screenshot(page,info,seam.id+'-day-portrait');
    await page.setViewportSize(landscape);
    await expect.poll(()=>frame.evaluate(()=>window.innerWidth)).toBeGreaterThan(720);
    await frame.evaluate(()=>Scene.debug().environmentLight(.78));
    await screenshot(page,info,seam.id+'-night-landscape');
    const outward=Math.min(path.length,mid+16);
    await drivePath(frame,path.slice(mid+1,outward),false);
    await drivePath(frame,path.slice(outward),true);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(path.at(-1));
    const reverse=path.slice(0,-1).reverse(), barrier=path.length-2-mid;
    const returnStart=Math.max(0,barrier-11),returnEnd=Math.min(reverse.length,barrier+12);
    await drivePath(frame,reverse.slice(0,returnStart),true);
    await drivePath(frame,reverse.slice(returnStart,returnEnd),false);
    await drivePath(frame,reverse.slice(returnEnd),true);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(path[0]);
  }
  expect(errors).toEqual([]);
});
