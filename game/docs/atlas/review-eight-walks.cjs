// Offline design atlas. No game, server, saves or network required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=path.join(__dirname,'2026-12-05-eight-walks.html');
const data=JSON.parse(fs.readFileSync(file,'utf8').match(/id="survey">([^<]+)<\/script>/)[1]);
let parcels=0,entries=0,doors=0,levels=0;
const at=(x,y)=>y*768+x;
// An approach may start several cells below the door. Match the final crossing.
function threshold(g,b,m,height){
 const a=g.knots.at(-2),z=g.knots.at(-1);
 return g.door===b.id&&a&&z&&a[0]===b.x+m.outside.x&&a[1]===b.y+m.outside.y&&a[2]===height&&
   z[0]===b.x+m.x&&z[1]===b.y+m.y&&z[2]===b.height;
}
module.exports={threshold};
if(require.main===module){
for(const d of data){
 const c=d.concept,H=new Map(c.heights.map(([x,y,z])=>[at(x,y),z])),street=new Set(c.street.map(p=>at(...p))),seen=new Set([at(...c.paths[0].cells[0])]),grade=new Map,used=new Set;
 for(let g of c.grades.filter(g=>!g.door))for(let j=1;j<g.knots.length;j++){
  let [x,y]=g.knots[j-1],[a,b]=g.knots[j];
  assert(x===a||y===b);
  for(let l=0;l<g.width;l++)for(let i=0;i<=Math.abs(x-a)+Math.abs(y-b);i++)
    grade.set(at(x+i*Math.sign(a-x)+(x===a?l:0),y+i*Math.sign(b-y)+(b===y?l:0)),g);
 }
 for(let v of seen)for(let k of [v+1,v-1,v+768,v-768]){
  if(!street.has(k))continue;
  const dz=Math.abs((H.get(k)||0)-(H.get(v)||0));
  if(dz<.002||grade.has(k)&&grade.get(k)===grade.get(v)&&dz<=.451)seen.add(k)
 }
 assert.equal(street.size,seen.size,d.name);for(let p of c.paths)for(let pair of p.cells)assert(seen.has(at(...pair)),p.label+' '+pair);
 if(d.r===8){assert.equal(c.joins.length,5);assert(c.joins.every(v=>v[2].length===3))}
 if(d.r===2)assert.equal(c.grades.filter(q=>q.door).length,15);
 let weird=0,large=0,shaped=0;
 for(let b of d.buildings){
  parcels++;const {x,y,w,h,grid}=b;assert.equal(grid.length,w*h);
  for(let i=0;i<w*h;i++)if(grid[i]!=='0'){
   let k=at(x+i%w,y+Math.floor(i/w));assert(!used.has(k),b.id);assert(!street.has(k),b.id);used.add(k)
  }
  if(!b.enter)continue;
  entries++;let complex=/[04]/.test(grid)||b.points?.length>4;
  if(complex)weird++;if(w*h>=64){large++;if(complex)shaped++}
  for(let m of b.doors){
   doors++;assert(seen.has(at(x+m.outside.x,y+m.outside.y)),b.id+' street');assert.equal(grid[m.y*w+m.x],'3',b.id);
   let approach=H.get(at(x+m.outside.x,y+m.outside.y))||0;
   if(approach!==b.height)assert(c.grades.some(g=>threshold(g,b,m,approach)),b.id+' threshold')
  }
  for(let v of b.venues){levels++;assert.equal(b.upperGrid.length,w*h,b.id)}
  {
   const cell=(x,y)=>y*w+x,blocked=new Set((b.counter||[]).map(p=>cell(...p)));
   for(let k of blocked)assert.equal(grid[k],'2',b.id+' fitting');
   const edges=new Set;
   for(let [i,j,a,t] of b.screens||[])for(let z=0;z<(a-i)+(t-j);z++){
    let k=cell(i+(a>i?z:0),j+(t>j?z:0));edges.add([k-(a>i?w:1),k].join())
   }
   const reached=new Set([cell(b.doors[0].x,b.doors[0].y)]);
   for(let k of reached)for(let h of [k+1,k-1,k+w,k-w])if(Math.abs(k%w-h%w)<=1&&+grid[h]>=2&&!blocked.has(h)&&!edges.has([Math.min(h,k),Math.max(h,k)].join()))reached.add(h);
   assert.equal(reached.size,[...grid].filter(q=>Number(q)>=2).length-blocked.size,b.id+' connected floor');
   if(b.talk)assert(reached.has(cell(...b.talk)),b.id+' conversation');
   for(let p of b.actors)assert(reached.has(cell(...p)),b.id+' service');
   for(let v of b.venues)assert(reached.has(cell(v.street[0]-x,v.street[1]-y)),b.id+' stair');
  }
 }
 console.log(d.name,seen.size+'/'+street.size+' street cells',weird+' shaped floors',shaped+'/'+large+' large',c.walks.length+' approaches');
}
assert.deepEqual([parcels,entries,doors,levels],[272,181,189,42]);
console.log({parcels,entries,doors,levels});
async function render(out){
 fs.mkdirSync(out,{recursive:true});const browser=await require('playwright').chromium.launch();
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(require('node:url').pathToFileURL(file).href);await page.evaluate(()=>document.body.className='proof');
 const snap=async n=>page.screenshot({path:path.join(out,n+'.png')});
 for(let i=0;i<8;i++){
   await page.evaluate(i=>{camera.selectedIndex=0;view.selectedIndex=0;setTown(i)},i);
   await snap((i+1)+'-walk');
   for(let [name,j,k] of [['sections',5,0],['town',1,0],['before',4,0],['angle',0,1],['approaches',2,0]]){
    await page.evaluate(([j,k])=>{camera.selectedIndex=k;view.selectedIndex=j;fit()},[j,k]);await snap((i+1)+'-'+name)
   }
   let lotNums=new Set([...data[i].concept.hero,...(i===7?[44,45,48,49,13]:i===0?[1]:[])]);
   for(let b of data[i].buildings.filter(b=>b.enter)){
    await page.evaluate(n=>selectLot(d.buildings.findIndex(q=>q.num===n)),b.num);
    if(lotNums.has(b.num))await snap((i+1)+'-room-'+b.num);
    for(let v of b.venues){
     await page.evaluate(f=>{floor.value=f;fit()},v.f);
     if(lotNums.has(b.num))await snap((i+1)+'-room-'+b.num+'-level'+v.f)
    }
   }
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
if(process.argv[2])render(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
}
