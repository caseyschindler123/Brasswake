'use strict';
// Repack the original painted images using sharp 0.34.5.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const inputs=require('./town_trade_inputs.json');
const root=path.resolve(__dirname,'../game'), manifest=path.join(__dirname,'packed_manifest.json');
const inventory=require(manifest);
const tile=192;
function original(key) {
  const row=inputs[key],bytes=fs.readFileSync(path.resolve(process.argv[2],row.file));
  if(sha(bytes)!==row.hash)throw Error(key+' source differs');
  return sharp(bytes);
}
async function write(image,filename){
  const dest=path.join(root,filename);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  const {data,info}=await image.webp({quality:93,alphaQuality:100,effort:6}).toBuffer({resolveWithObject:true});
  const hash=sha(data);
  let record=inventory.find(i=>i.path===filename);
  if(!record)inventory.push(record={path:filename});
  const previous=record.sha256;
  Object.assign(record,{size:data.length,sha256:hash,dimensions:[info.width,info.height]});
  fs.writeFileSync(dest,data);
  if(filename.startsWith('art/characters/')){
    const bank=path.join(root,'docs/character-assets/character-bank.json');
    const before=fs.readFileSync(bank,'utf8');
    if(!before.includes(previous))throw Error('Unknown bank revision');
    fs.writeFileSync(bank,before.replaceAll(previous,hash));
  }
  console.log(filename,hash);
}
const clear=(width,height)=>sharp({create:{width,height,channels:4,background:'#00000000'}});
async function pack(){
  await write(original('port').resize(352,352),'art/p/named/tamsin.webp');
  // Match the five 248px projection slots, standing line y=335 and 282px body.
  const poses=[];
  for(let i=0;i<5;i++){
    const {data,info}=await original('turn').extract({left:434*i,top:78,width:434,height:602})
      .png().toBuffer().then(b=>sharp(b).trim({threshold:35}).png().toBuffer())
      .then(b=>sharp(b).resize({height:282}).png().toBuffer({resolveWithObject:true}));
    poses.push({input:data,left:248*i+Math.round((248-info.width)/2),top:53});
  }
  await write(clear(1240,344).composite(poses),'art/characters/bodies/named/images/turn-tamsin.webp');
  const pieces=[];
  async function add(input){
    const i=pieces.length,{data,info}=await sharp(input).resize(tile-6,tile-6,{fit:'inside'}).png().toBuffer({resolveWithObject:true});
    pieces.push({input:data,left:tile*(i%6)+Math.round((tile-info.width)/2),top:tile*(1+Math.floor(i/6))-info.height-2});
  }
  // Warehouse goods, shop equipment, sales desks, smithy and three carved estate pieces.
  // A few cells have tiny stray flecks from the neighboring cutout at their edges.
  async function cell(key,left,top,width,height){
    const raw={width,height,channels:4};
    const data=await original(key).extract({left,top,width,height}).ensureAlpha().raw().toBuffer();
    const keep=new Uint8Array(width*height),queue=[];
    function offer(i){
      if(!keep[i]&&data[i*4+3]>36){keep[i]=1;queue.push(i);}
    }
    for(let y=30;y<height-30;y++)for(let x=30;x<width-30;x++)offer(y*width+x);
    for(let j=0;j<queue.length;j++){
      const i=queue[j];
      if(i%width)offer(i-1);
      if(i%width<width-1)offer(i+1);
      if(i>=width)offer(i-width);
      if(i<width*(height-1))offer(i+width);
    }
    for(let i=0;i<keep.length;i++)if(!keep[i])data[4*i+3]=0;
    const cut=await sharp(data,{raw}).png().toBuffer();
    await add(await sharp(cut).trim({threshold:36}).png().toBuffer());
  }
  for(const key of ['stock','work','desks','forge','trade']){
    const n=key==='forge'?3:4;
    for(let i=key==='trade'?13:0;i<n*n;i++){
      const x=key==='trade'?[0,318,626,943,1254]:key==='forge'?[0,416,846,1254]:[0,314,627,941,1254];
      const y=key==='trade'?[0,315,620,934,1254]:key==='forge'?[0,416,842,1254]:[0,313,626,940,1254];
      const a=i%n,b=Math.floor(i/n);
      await cell(key,x[a],y[b],x[a+1]-x[a],y[b+1]-y[b]);
    }
  }
  await write(clear(6*tile,10*tile).composite(pieces),'art/venues/town-trade.webp');
  const old=fs.readFileSync(manifest,'utf8');
  fs.writeFileSync(manifest,JSON.stringify(inventory,null,2)+(old.endsWith('\n')?'\n':''));
}
pack().catch(e=>{console.error(e);process.exitCode=1});
