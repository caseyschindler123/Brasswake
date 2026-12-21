const assert = require('node:assert/strict');
const { test } = require('node:test');
const E = require('../src/seasonal_environment');

const day = 5_400_000;
const phaseStart = (n, phase) => n * day + { dawn:900_000, day:1_500_000, dusk:3_900_000 }[phase];

test('seasonal weights sum to one and meet at each boundary including winter rollover', () => {
  for (let i = 10; i <= 40; i += 10) {
    const before = E.seasons({ elapsedMs:i*day-1 });
    const after = E.seasons({ elapsedMs:i*day });
    for (const name of Object.keys(before)) assert.ok(Math.abs(before[name]-after[name]) < 1e-9);
    assert.equal(Object.values(after).reduce((a,b) => a+b),1);
  }
  assert.deepEqual(E.seasons({elapsedMs:15*day}), {spring:0,summer:1,autumn:0,winter:0});
});

test('solar light matches at dawn and dusk boundaries and keeps noon untinted', () => {
  const sun = (phase, elapsedMs) => E.daylight({absoluteDay:0, phase, elapsedMs}, phaseStart);
  assert.equal(sun('dawn',900_000).night,1);
  assert.equal(sun('dawn',1_200_000).tint,1);
  assert.equal(sun('day',day/2).tint,0);
  assert.equal(sun('dusk',3_900_000).night,0);
  assert.equal(sun('dusk',4_500_000).night,1);
});

test('Tallyport accumulates only during scheduled snowfall and melts by the next dawn', () => {
  const event = {kind:'snow',intensity:.24,atMs:30*day+1_800_000,endMs:30*day+2_100_000,thawMs:31*day+900_000};
  const field = (elapsedMs, weather=event, region=1) => E.snow({absoluteDay:Math.floor(elapsedMs/day),elapsedMs}, weather,region,phaseStart);
  assert.equal(field(event.atMs),0);
  assert.equal(field(event.atMs+150_000),.12);
  assert.equal(field(event.endMs),.24);
  const overnight = 31*day+450_000;
  assert.equal(field(overnight),field(overnight,{accumulation:.24}));
  assert.equal(field(event.thawMs,{kind:'clear'}),0);
  assert.equal(field(36*day,{kind:'clear'}),0);
  assert.ok(field(35*day,{kind:'clear'},7) > field(35*day,{kind:'clear'},4));
});

test('display settings persist only boolean device options', () => {
  assert.equal(E.setPreference('reducedEffects',true),true);
  assert.equal(E.settings().reducedEffects,true);
  assert.equal(E.setPreference('reducedEffects','false'),false);
  assert.equal(E.setPreference('__proto__',true),false);
  assert.equal(E.setPreference('reducedEffects',false),true);
  assert.equal(E.settings().reducedEffects,false);
});

test('winter exposes branching on deciduous trees only', () => {
  const {runInNewContext}=require('node:vm');
  const source=require('node:fs').readFileSync(require.resolve('../src/scene_environment'),'utf8');
  const context={ Landscape:require('../src/landscape'), clamp:(v,a,b)=>Math.max(a,Math.min(b,v)) };
  const proof=runInNewContext(source+`
    environmentSeasons={winter:1};
    const crown={key:'tree7',r:4,species:1,stage:3,x:20,y:21,w:80,h:100,originX:36,originY:94};
    const bare=dormantTreeWeight(crown);
    const evergreen=dormantTreeWeight({...crown,r:7});
    const mushroom=dormantTreeWeight({...crown,r:6,species:0});
    environmentSeasons={winter:0};
    [bare, evergreen, mushroom, dormantTreeWeight(crown)]
  `,context);
  assert.deepEqual(Array.from(proof),[1,0,0,0]);
});

test('dormant crop colors follow the real farm rule and leave the underlying crop intact',()=>{
  const {runInNewContext}=require('node:vm');
  const source=require('node:fs').readFileSync(require.resolve('../src/scene_environment'),'utf8');
  const frame={data:new Uint8ClampedArray([60,150,35,255])};
  const context={ FarmSeasons:require('../src/farm_seasons'),
    mk:(width,height)=>({width,height,getContext:()=>({drawImage(){},getImageData:()=>frame,putImageData(){}})}) };
  const proof=runInNewContext(source+`
    environmentCalendar={season:'winter'};
    environmentWeather[4]={kind:'clear'};
    const original={width:1,height:1,sm:true};
    const crop={kind:'farmplot',crop:'oats',r:4,greenhouse:false};
    [environmentCropImage(crop,original)!==original,
     environmentCropImage({...crop,greenhouse:true},original)===original,
     environmentCropImage({...crop,crop:'barley'},original)===original,
     crop.crop, crop.greenhouse]
  `,context);
  assert.deepEqual(Array.from(proof),[true,true,true,'oats',false]);
});

test('a light snowfall fills the visible height immediately and recycles a bounded set of flakes',()=>{
  const {runInNewContext}=require('node:vm');
  const source=require('node:fs').readFileSync(require.resolve('../src/scene_environment'),'utf8');
  const parts=[];
  const fill=runInNewContext(source+';fillSnowfall',{parts,vw:195,vh:360});
  fill(24);
  assert.equal(parts.length,24);
  assert.equal(new Set(parts.map(p=>Math.floor(p.y/90))).size,4);
  const survivor=parts[1];
  parts.shift();
  fill(24);
  assert.equal(parts[0],survivor);
  assert.equal(parts.length,24);
  assert.ok(parts.at(-1).y<0);
  fill(19);
  assert.equal(parts.length,19);
  assert.ok(parts.every(p=>p.x>=0&&p.x<195&&p.s>=0&&p.s<=1));
});

test('the registered bark cut keeps connected paint and removes disconnected foliage',()=>{
  const {runInNewContext}=require('node:vm');
  const source=require('node:fs').readFileSync(require.resolve('../src/scene_environment'),'utf8');
  const proof=runInNewContext(source+`
    const w=10,h=20,data=new Uint8ClampedArray(w*h*4);
    const pixel=(x,y,color)=>data.set(color,(y*w+x)*4);
    for(let y=4;y<20;y++)for(let x=4;x<6;x++)pixel(x,y,[165,154,146,255]);
    pixel(1,3,[178,175,171,255]);
    pixel(3,7,[63,108,42,255]);
    const im={width:w,height:h,getContext:()=>({getImageData:()=>({data})})};
    const valid=paintRegisteredBark({putImageData(){}},im,
      {r:1,species:1,flip:false,w,h,originX:5,originY:19});
    [valid,data[(7*w+4)*4+3],data[(7*w+3)*4+3],data[(3*w+1)*4+3]]
  `,{});
  assert.deepEqual(Array.from(proof),[true,255,0,0]);
});

test('cold seasonal variants share one build per frame and retain warm hits',()=>{
  const {runInNewContext}=require('node:vm');
  const source=require('node:fs').readFileSync(require.resolve('../src/scene_environment'),'utf8');
  const context={mk:(width,height)=>({width,height,getContext:()=>({
    drawImage(){},getImageData:()=>({data:new Uint8ClampedArray([40,100,30,255])}),putImageData(){}
  })})};
  const proof=runInNewContext(source+`
    const tree={width:1,height:1};
    const autumn=environmentCanopy(tree,'autumn');
    const blocked=environmentCanopy(tree,'spring')===null;
    const hit=environmentCanopy(tree,'autumn')===autumn;
    environmentFoliageBuilds=0;
    [!!autumn,blocked,hit,!!environmentCanopy(tree,'spring')]
  `,context);
  assert.deepEqual(Array.from(proof),[true,true,true,true]);
});

test('a borrowed winter crown mounts at the original painted root',()=>{
  const {runInNewContext}=require('node:vm');
  const source=require('node:fs').readFileSync(require.resolve('../src/scene_environment'),'utf8');
  const d={width:10,height:20};
  const context={clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),lw:c=>c.width,lh:c=>c.height,
    landscapePiece:()=>({c:d,ax:5,ay:19}),mk:(width,height)=>({width,height,getContext:()=>({
      getImageData:()=>({data:new Uint8ClampedArray(800)}),putImageData(){}
    })})};
  const proof=runInNewContext(source+`
    paintRegisteredBark=()=>true;
    const im={width:20,height:40};
    const commands=[];
    const g={save(){},restore(){},drawImage(image,...args){commands.push(args);}};
    const ok=paintBorrowedBark(g,im,{r:4,species:1,key:'tree7',w:20,h:40,originX:8,originY:38,flip:true});
    [ok, ...commands]
  `,context);
  assert.equal(proof[0],true);
  const donor=Array.from(proof[1]),root=Array.from(proof[2]);
  assert.equal(donor[0]+donor[2]*.5,12);
  assert.equal(donor[1]+donor[3]*.95,38);
  assert.deepEqual(root,[0,34,20,6,0,34,20,6]);
});
