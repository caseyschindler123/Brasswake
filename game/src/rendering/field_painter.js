// Shared pose fitting and paint composition. Keep the worker self-contained for offline builds.
function createFieldPainter(self,here,local,clothStorage){
'use strict';
const postMessage=(msg,transfer)=>self.postMessage(msg,transfer);
const document={createElement(k){if(k!=='canvas')throw Error('Expected canvas');return local?globalThis.document.createElement('canvas'):new OffscreenCanvas(2,2)}};
const asset=path=>new URL(path,here).href;
async function blobAsset(source){
 const result=await fetch(asset(source));
 if(!result.ok)throw Error('Missing asset '+source);
 return result.blob()
}
async function decodeArt(source){
 if(!local)return createImageBitmap(await blobAsset(source));
 const img=new Image();img.src=asset(source);
 try{await img.decode();return img}catch(e){throw Error('Decode '+source+' '+String(e))}
}
const artPaths={"cut-heads/dark-bald.webp":"art/characters/faces/people/man-dark-bald-none.webp","cut-heads/dark-gathered.webp":"art/characters/hair/people/man-dark-gathered-none.webp","cut-heads/dark-loose.webp":"art/characters/hair/people/man-dark-loose-none.webp","cut-heads/dark-short.webp":"art/characters/hair/people/man-dark-short-none.webp","cut-heads/light-bald.webp":"art/characters/faces/people/man-light-bald-none.webp","cut-heads/light-gathered.webp":"art/characters/hair/people/man-light-gathered-none.webp","cut-heads/light-loose.webp":"art/characters/hair/people/man-light-loose-none.webp","cut-heads/light-short.webp":"art/characters/hair/people/man-light-short-none.webp","cut-heads/standard-bald.webp":"art/characters/faces/people/man-standard-bald-none.webp","cut-heads/standard-gathered.webp":"art/characters/hair/people/man-standard-gathered-none.webp","cut-heads/standard-loose.webp":"art/characters/hair/people/man-standard-loose-none.webp","cut-heads/standard-short.webp":"art/characters/hair/people/man-standard-short-none.webp","field/travel/armor/cloth/chain-m1.webp":"art/characters/armor/cloth/chain-m1.webp","field/travel/armor/cloth/chain-m2.webp":"art/characters/armor/cloth/chain-m2.webp","field/travel/armor/cloth/chain-w1.webp":"art/characters/armor/cloth/chain-w1.webp","field/travel/armor/cloth/chain-w2.webp":"art/characters/armor/cloth/chain-w2.webp","field/travel/armor/cloth/gothic-m1.webp":"art/characters/armor/cloth/gothic-m1.webp","field/travel/armor/cloth/gothic-m2.webp":"art/characters/armor/cloth/gothic-m2.webp","field/travel/armor/cloth/gothic-w1.webp":"art/characters/armor/cloth/gothic-w1.webp","field/travel/armor/cloth/gothic-w2.webp":"art/characters/armor/cloth/gothic-w2.webp","field/travel/armor/cloth/leather-m1.webp":"art/characters/armor/cloth/leather-m1.webp","field/travel/armor/cloth/leather-m2.webp":"art/characters/armor/cloth/leather-m2.webp","field/travel/armor/cloth/leather-w1.webp":"art/characters/armor/cloth/leather-w1.webp","field/travel/armor/cloth/leather-w2.webp":"art/characters/armor/cloth/leather-w2.webp","field/travel/armor/cloth/milanese-m1.webp":"art/characters/armor/cloth/milanese-m1.webp","field/travel/armor/cloth/milanese-m2.webp":"art/characters/armor/cloth/milanese-m2.webp","field/travel/armor/cloth/milanese-w1.webp":"art/characters/armor/cloth/milanese-w1.webp","field/travel/armor/cloth/milanese-w2.webp":"art/characters/armor/cloth/milanese-w2.webp","field/travel/armor/cloth/plate-m1.webp":"art/characters/armor/cloth/plate-m1.webp","field/travel/armor/cloth/plate-m2.webp":"art/characters/armor/cloth/plate-m2.webp","field/travel/armor/cloth/plate-w1.webp":"art/characters/armor/cloth/plate-w1.webp","field/travel/armor/cloth/plate-w2.webp":"art/characters/armor/cloth/plate-w2.webp","field/travel/armor/cloth/studded-m1.webp":"art/characters/armor/cloth/studded-m1.webp","field/travel/armor/cloth/studded-m2.webp":"art/characters/armor/cloth/studded-m2.webp","field/travel/armor/cloth/studded-w1.webp":"art/characters/armor/cloth/studded-w1.webp","field/travel/armor/cloth/studded-w2.webp":"art/characters/armor/cloth/studded-w2.webp","field/travel/armor/cloth/sunburst-m1.webp":"art/characters/armor/cloth/sunburst-m1.webp","field/travel/armor/cloth/sunburst-m2.webp":"art/characters/armor/cloth/sunburst-m2.webp","field/travel/armor/cloth/sunburst-w1.webp":"art/characters/armor/cloth/sunburst-w1.webp","field/travel/armor/cloth/sunburst-w2.webp":"art/characters/armor/cloth/sunburst-w2.webp","field/travel/clothing/cloth/courier-m1.webp":"art/characters/clothing/cloth/courier-m1.webp","field/travel/clothing/cloth/courier-m2.webp":"art/characters/clothing/cloth/courier-m2.webp","field/travel/clothing/cloth/courier-w1.webp":"art/characters/clothing/cloth/courier-w1.webp","field/travel/clothing/cloth/courier-w2.webp":"art/characters/clothing/cloth/courier-w2.webp","field/travel/clothing/cloth/death-m1.webp":"art/characters/clothing/cloth/death-m1.webp","field/travel/clothing/cloth/death-m2.webp":"art/characters/clothing/cloth/death-m2.webp","field/travel/clothing/cloth/death-w1.webp":"art/characters/clothing/cloth/death-w1.webp","field/travel/clothing/cloth/death-w2.webp":"art/characters/clothing/cloth/death-w2.webp","field/travel/clothing/cloth/embroidered-m1.webp":"art/characters/clothing/cloth/embroidered-m1.webp","field/travel/clothing/cloth/embroidered-m2.webp":"art/characters/clothing/cloth/embroidered-m2.webp","field/travel/clothing/cloth/embroidered-w1.webp":"art/characters/clothing/cloth/embroidered-w1.webp","field/travel/clothing/cloth/embroidered-w2.webp":"art/characters/clothing/cloth/embroidered-w2.webp","field/travel/clothing/cloth/hood-m1.webp":"art/characters/clothing/cloth/hood-m1.webp","field/travel/clothing/cloth/hood-m2.webp":"art/characters/clothing/cloth/hood-m2.webp","field/travel/clothing/cloth/hood-w1.webp":"art/characters/clothing/cloth/hood-w1.webp","field/travel/clothing/cloth/hood-w2.webp":"art/characters/clothing/cloth/hood-w2.webp","field/travel/clothing/cloth/robe-m1.webp":"art/characters/clothing/cloth/robe-m1.webp","field/travel/clothing/cloth/robe-m2.webp":"art/characters/clothing/cloth/robe-m2.webp","field/travel/clothing/cloth/robe-w1.webp":"art/characters/clothing/cloth/robe-w1.webp","field/travel/clothing/cloth/robe-w2.webp":"art/characters/clothing/cloth/robe-w2.webp","field/travel/clothing/cloth/tunic-m1.webp":"art/characters/clothing/cloth/tunic-m1.webp","field/travel/clothing/cloth/tunic-m2.webp":"art/characters/clothing/cloth/tunic-m2.webp","field/travel/clothing/cloth/tunic-w1.webp":"art/characters/clothing/cloth/tunic-w1.webp","field/travel/clothing/cloth/tunic-w2.webp":"art/characters/clothing/cloth/tunic-w2.webp","field/travel/clothing/cloth/work-m1.webp":"art/characters/clothing/cloth/work-m1.webp","field/travel/clothing/cloth/work-m2.webp":"art/characters/clothing/cloth/work-m2.webp","field/travel/clothing/cloth/work-w1.webp":"art/characters/clothing/cloth/work-w1.webp","field/travel/clothing/cloth/work-w2.webp":"art/characters/clothing/cloth/work-w2.webp","wardrobe/man-dark-bald-dojo-8.webp":"art/characters/headwear/people/man-dark-bald-dojo-8.webp","wardrobe/man-dark-bald-head-1.webp":"art/characters/headwear/people/man-dark-bald-head-1.webp","wardrobe/man-dark-bald-head-3.webp":"art/characters/headwear/people/man-dark-bald-head-3.webp","wardrobe/man-dark-bald-head-4.webp":"art/characters/headwear/people/man-dark-bald-head-4.webp","wardrobe/man-dark-bald-head-5.webp":"art/characters/headwear/people/man-dark-bald-head-5.webp","wardrobe/man-dark-bald-leather.webp":"art/characters/headwear/people/man-dark-bald-leather.webp","wardrobe/man-dark-bald-steel.webp":"art/characters/headwear/people/man-dark-bald-steel.webp","wardrobe/man-dark-bald-wool.webp":"art/characters/headwear/people/man-dark-bald-wool.webp","wardrobe/man-dark-gathered-dojo-8.webp":"art/characters/headwear/people/man-dark-gathered-dojo-8.webp","wardrobe/man-dark-gathered-head-4.webp":"art/characters/headwear/people/man-dark-gathered-head-4.webp","wardrobe/man-dark-gathered-head-5.webp":"art/characters/headwear/people/man-dark-gathered-head-5.webp","wardrobe/man-dark-gathered-leather.webp":"art/characters/headwear/people/man-dark-gathered-leather.webp","wardrobe/man-dark-gathered-steel.webp":"art/characters/headwear/people/man-dark-gathered-steel.webp","wardrobe/man-dark-gathered-wool.webp":"art/characters/headwear/people/man-dark-gathered-wool.webp","wardrobe/man-dark-loose-dojo-8.webp":"art/characters/headwear/people/man-dark-loose-dojo-8.webp","wardrobe/man-dark-loose-head-4.webp":"art/characters/headwear/people/man-dark-loose-head-4.webp","wardrobe/man-dark-loose-head-5.webp":"art/characters/headwear/people/man-dark-loose-head-5.webp","wardrobe/man-dark-loose-leather.webp":"art/characters/headwear/people/man-dark-loose-leather.webp","wardrobe/man-dark-loose-steel.webp":"art/characters/headwear/people/man-dark-loose-steel.webp","wardrobe/man-dark-loose-wool.webp":"art/characters/headwear/people/man-dark-loose-wool.webp","wardrobe/man-dark-shaggy-dojo-8.webp":"art/characters/headwear/people/man-dark-shaggy-dojo-8.webp","wardrobe/man-dark-shaggy-head-4.webp":"art/characters/headwear/people/man-dark-shaggy-head-4.webp","wardrobe/man-dark-shaggy-head-5.webp":"art/characters/headwear/people/man-dark-shaggy-head-5.webp","wardrobe/man-dark-shaggy-leather.webp":"art/characters/headwear/people/man-dark-shaggy-leather.webp","wardrobe/man-dark-shaggy-none.webp":"art/characters/hair/people/man-dark-shaggy-none.webp","wardrobe/man-dark-shaggy-steel.webp":"art/characters/headwear/people/man-dark-shaggy-steel.webp","wardrobe/man-dark-shaggy-wool.webp":"art/characters/headwear/people/man-dark-shaggy-wool.webp","wardrobe/man-dark-short-dojo-8.webp":"art/characters/headwear/people/man-dark-short-dojo-8.webp","wardrobe/man-dark-short-head-4.webp":"art/characters/headwear/people/man-dark-short-head-4.webp","wardrobe/man-dark-short-head-5.webp":"art/characters/headwear/people/man-dark-short-head-5.webp","wardrobe/man-dark-short-leather.webp":"art/characters/headwear/people/man-dark-short-leather.webp","wardrobe/man-dark-short-steel.webp":"art/characters/headwear/people/man-dark-short-steel.webp","wardrobe/man-dark-short-wool.webp":"art/characters/headwear/people/man-dark-short-wool.webp","wardrobe/man-light-bald-dojo-8.webp":"art/characters/headwear/people/man-light-bald-dojo-8.webp","wardrobe/man-light-bald-head-1.webp":"art/characters/headwear/people/man-light-bald-head-1.webp","wardrobe/man-light-bald-head-3.webp":"art/characters/headwear/people/man-light-bald-head-3.webp","wardrobe/man-light-bald-head-4.webp":"art/characters/headwear/people/man-light-bald-head-4.webp","wardrobe/man-light-bald-head-5.webp":"art/characters/headwear/people/man-light-bald-head-5.webp","wardrobe/man-light-bald-leather.webp":"art/characters/headwear/people/man-light-bald-leather.webp","wardrobe/man-light-bald-steel.webp":"art/characters/headwear/people/man-light-bald-steel.webp","wardrobe/man-light-bald-wool.webp":"art/characters/headwear/people/man-light-bald-wool.webp","wardrobe/man-light-gathered-dojo-8.webp":"art/characters/headwear/people/man-light-gathered-dojo-8.webp","wardrobe/man-light-gathered-head-4.webp":"art/characters/headwear/people/man-light-gathered-head-4.webp","wardrobe/man-light-gathered-head-5.webp":"art/characters/headwear/people/man-light-gathered-head-5.webp","wardrobe/man-light-gathered-leather.webp":"art/characters/headwear/people/man-light-gathered-leather.webp","wardrobe/man-light-gathered-steel.webp":"art/characters/headwear/people/man-light-gathered-steel.webp","wardrobe/man-light-gathered-wool.webp":"art/characters/headwear/people/man-light-gathered-wool.webp","wardrobe/man-light-loose-dojo-8.webp":"art/characters/headwear/people/man-light-loose-dojo-8.webp","wardrobe/man-light-loose-head-4.webp":"art/characters/headwear/people/man-light-loose-head-4.webp","wardrobe/man-light-loose-head-5.webp":"art/characters/headwear/people/man-light-loose-head-5.webp","wardrobe/man-light-loose-leather.webp":"art/characters/headwear/people/man-light-loose-leather.webp","wardrobe/man-light-loose-steel.webp":"art/characters/headwear/people/man-light-loose-steel.webp","wardrobe/man-light-loose-wool.webp":"art/characters/headwear/people/man-light-loose-wool.webp","wardrobe/man-light-shaggy-dojo-8.webp":"art/characters/headwear/people/man-light-shaggy-dojo-8.webp","wardrobe/man-light-shaggy-head-4.webp":"art/characters/headwear/people/man-light-shaggy-head-4.webp","wardrobe/man-light-shaggy-head-5.webp":"art/characters/headwear/people/man-light-shaggy-head-5.webp","wardrobe/man-light-shaggy-leather.webp":"art/characters/headwear/people/man-light-shaggy-leather.webp","wardrobe/man-light-shaggy-none.webp":"art/characters/hair/people/man-light-shaggy-none.webp","wardrobe/man-light-shaggy-steel.webp":"art/characters/headwear/people/man-light-shaggy-steel.webp","wardrobe/man-light-shaggy-wool.webp":"art/characters/headwear/people/man-light-shaggy-wool.webp","wardrobe/man-light-short-dojo-8.webp":"art/characters/headwear/people/man-light-short-dojo-8.webp","wardrobe/man-light-short-head-4.webp":"art/characters/headwear/people/man-light-short-head-4.webp","wardrobe/man-light-short-head-5.webp":"art/characters/headwear/people/man-light-short-head-5.webp","wardrobe/man-light-short-leather.webp":"art/characters/headwear/people/man-light-short-leather.webp","wardrobe/man-light-short-steel.webp":"art/characters/headwear/people/man-light-short-steel.webp","wardrobe/man-light-short-wool.webp":"art/characters/headwear/people/man-light-short-wool.webp","wardrobe/man-standard-bald-dojo-8.webp":"art/characters/headwear/people/man-standard-bald-dojo-8.webp","wardrobe/man-standard-bald-head-1.webp":"art/characters/headwear/people/man-standard-bald-head-1.webp","wardrobe/man-standard-bald-head-3.webp":"art/characters/headwear/people/man-standard-bald-head-3.webp","wardrobe/man-standard-bald-head-4.webp":"art/characters/headwear/people/man-standard-bald-head-4.webp","wardrobe/man-standard-bald-head-5.webp":"art/characters/headwear/people/man-standard-bald-head-5.webp","wardrobe/man-standard-bald-leather.webp":"art/characters/headwear/people/man-standard-bald-leather.webp","wardrobe/man-standard-bald-steel.webp":"art/characters/headwear/people/man-standard-bald-steel.webp","wardrobe/man-standard-bald-wool.webp":"art/characters/headwear/people/man-standard-bald-wool.webp","wardrobe/man-standard-gathered-dojo-8.webp":"art/characters/headwear/people/man-standard-gathered-dojo-8.webp","wardrobe/man-standard-gathered-head-4.webp":"art/characters/headwear/people/man-standard-gathered-head-4.webp","wardrobe/man-standard-gathered-head-5.webp":"art/characters/headwear/people/man-standard-gathered-head-5.webp","wardrobe/man-standard-gathered-leather.webp":"art/characters/headwear/people/man-standard-gathered-leather.webp","wardrobe/man-standard-gathered-steel.webp":"art/characters/headwear/people/man-standard-gathered-steel.webp","wardrobe/man-standard-gathered-wool.webp":"art/characters/headwear/people/man-standard-gathered-wool.webp","wardrobe/man-standard-loose-dojo-8.webp":"art/characters/headwear/people/man-standard-loose-dojo-8.webp","wardrobe/man-standard-loose-head-4.webp":"art/characters/headwear/people/man-standard-loose-head-4.webp","wardrobe/man-standard-loose-head-5.webp":"art/characters/headwear/people/man-standard-loose-head-5.webp","wardrobe/man-standard-loose-leather.webp":"art/characters/headwear/people/man-standard-loose-leather.webp","wardrobe/man-standard-loose-steel.webp":"art/characters/headwear/people/man-standard-loose-steel.webp","wardrobe/man-standard-loose-wool.webp":"art/characters/headwear/people/man-standard-loose-wool.webp","wardrobe/man-standard-shaggy-dojo-8.webp":"art/characters/headwear/people/man-standard-shaggy-dojo-8.webp","wardrobe/man-standard-shaggy-head-4.webp":"art/characters/headwear/people/man-standard-shaggy-head-4.webp","wardrobe/man-standard-shaggy-head-5.webp":"art/characters/headwear/people/man-standard-shaggy-head-5.webp","wardrobe/man-standard-shaggy-leather.webp":"art/characters/headwear/people/man-standard-shaggy-leather.webp","wardrobe/man-standard-shaggy-none.webp":"art/characters/hair/people/man-standard-shaggy-none.webp","wardrobe/man-standard-shaggy-steel.webp":"art/characters/headwear/people/man-standard-shaggy-steel.webp","wardrobe/man-standard-shaggy-wool.webp":"art/characters/headwear/people/man-standard-shaggy-wool.webp","wardrobe/man-standard-short-dojo-8.webp":"art/characters/headwear/people/man-standard-short-dojo-8.webp","wardrobe/man-standard-short-head-4.webp":"art/characters/headwear/people/man-standard-short-head-4.webp","wardrobe/man-standard-short-head-5.webp":"art/characters/headwear/people/man-standard-short-head-5.webp","wardrobe/man-standard-short-leather.webp":"art/characters/headwear/people/man-standard-short-leather.webp","wardrobe/man-standard-short-steel.webp":"art/characters/headwear/people/man-standard-short-steel.webp","wardrobe/man-standard-short-wool.webp":"art/characters/headwear/people/man-standard-short-wool.webp","wardrobe/woman-dark-bald-dojo-8.webp":"art/characters/headwear/people/woman-dark-bald-dojo-8.webp","wardrobe/woman-dark-bald-head-1.webp":"art/characters/headwear/people/woman-dark-bald-head-1.webp","wardrobe/woman-dark-bald-head-3.webp":"art/characters/headwear/people/woman-dark-bald-head-3.webp","wardrobe/woman-dark-bald-head-4.webp":"art/characters/headwear/people/woman-dark-bald-head-4.webp","wardrobe/woman-dark-bald-head-5.webp":"art/characters/headwear/people/woman-dark-bald-head-5.webp","wardrobe/woman-dark-bald-leather.webp":"art/characters/headwear/people/woman-dark-bald-leather.webp","wardrobe/woman-dark-bald-none.webp":"art/characters/faces/people/woman-dark-bald-none.webp","wardrobe/woman-dark-bald-steel.webp":"art/characters/headwear/people/woman-dark-bald-steel.webp","wardrobe/woman-dark-bald-wool.webp":"art/characters/headwear/people/woman-dark-bald-wool.webp","wardrobe/woman-dark-braid-dojo-8.webp":"art/characters/headwear/people/woman-dark-braid-dojo-8.webp","wardrobe/woman-dark-braid-head-4.webp":"art/characters/headwear/people/woman-dark-braid-head-4.webp","wardrobe/woman-dark-braid-head-5.webp":"art/characters/headwear/people/woman-dark-braid-head-5.webp","wardrobe/woman-dark-braid-leather.webp":"art/characters/headwear/people/woman-dark-braid-leather.webp","wardrobe/woman-dark-braid-none.webp":"art/characters/hair/people/woman-dark-braid-none.webp","wardrobe/woman-dark-braid-steel.webp":"art/characters/headwear/people/woman-dark-braid-steel.webp","wardrobe/woman-dark-braid-wool.webp":"art/characters/headwear/people/woman-dark-braid-wool.webp","wardrobe/woman-dark-gathered-dojo-8.webp":"art/characters/headwear/people/woman-dark-gathered-dojo-8.webp","wardrobe/woman-dark-gathered-head-4.webp":"art/characters/headwear/people/woman-dark-gathered-head-4.webp","wardrobe/woman-dark-gathered-head-5.webp":"art/characters/headwear/people/woman-dark-gathered-head-5.webp","wardrobe/woman-dark-gathered-leather.webp":"art/characters/headwear/people/woman-dark-gathered-leather.webp","wardrobe/woman-dark-gathered-none.webp":"art/characters/hair/people/woman-dark-gathered-none.webp","wardrobe/woman-dark-gathered-steel.webp":"art/characters/headwear/people/woman-dark-gathered-steel.webp","wardrobe/woman-dark-gathered-wool.webp":"art/characters/headwear/people/woman-dark-gathered-wool.webp","wardrobe/woman-dark-loose-dojo-8.webp":"art/characters/headwear/people/woman-dark-loose-dojo-8.webp","wardrobe/woman-dark-loose-head-4.webp":"art/characters/headwear/people/woman-dark-loose-head-4.webp","wardrobe/woman-dark-loose-head-5.webp":"art/characters/headwear/people/woman-dark-loose-head-5.webp","wardrobe/woman-dark-loose-leather.webp":"art/characters/headwear/people/woman-dark-loose-leather.webp","wardrobe/woman-dark-loose-none.webp":"art/characters/hair/people/woman-dark-loose-none.webp","wardrobe/woman-dark-loose-steel.webp":"art/characters/headwear/people/woman-dark-loose-steel.webp","wardrobe/woman-dark-loose-wool.webp":"art/characters/headwear/people/woman-dark-loose-wool.webp","wardrobe/woman-dark-shaggy-dojo-8.webp":"art/characters/headwear/people/woman-dark-shaggy-dojo-8.webp","wardrobe/woman-dark-shaggy-head-4.webp":"art/characters/headwear/people/woman-dark-shaggy-head-4.webp","wardrobe/woman-dark-shaggy-head-5.webp":"art/characters/headwear/people/woman-dark-shaggy-head-5.webp","wardrobe/woman-dark-shaggy-leather.webp":"art/characters/headwear/people/woman-dark-shaggy-leather.webp","wardrobe/woman-dark-shaggy-none.webp":"art/characters/hair/people/woman-dark-shaggy-none.webp","wardrobe/woman-dark-shaggy-steel.webp":"art/characters/headwear/people/woman-dark-shaggy-steel.webp","wardrobe/woman-dark-shaggy-wool.webp":"art/characters/headwear/people/woman-dark-shaggy-wool.webp","wardrobe/woman-dark-short-dojo-8.webp":"art/characters/headwear/people/woman-dark-short-dojo-8.webp","wardrobe/woman-dark-short-head-4.webp":"art/characters/headwear/people/woman-dark-short-head-4.webp","wardrobe/woman-dark-short-head-5.webp":"art/characters/headwear/people/woman-dark-short-head-5.webp","wardrobe/woman-dark-short-leather.webp":"art/characters/headwear/people/woman-dark-short-leather.webp","wardrobe/woman-dark-short-none.webp":"art/characters/hair/people/woman-dark-short-none.webp","wardrobe/woman-dark-short-steel.webp":"art/characters/headwear/people/woman-dark-short-steel.webp","wardrobe/woman-dark-short-wool.webp":"art/characters/headwear/people/woman-dark-short-wool.webp","wardrobe/woman-light-bald-dojo-8.webp":"art/characters/headwear/people/woman-light-bald-dojo-8.webp","wardrobe/woman-light-bald-head-1.webp":"art/characters/headwear/people/woman-light-bald-head-1.webp","wardrobe/woman-light-bald-head-3.webp":"art/characters/headwear/people/woman-light-bald-head-3.webp","wardrobe/woman-light-bald-head-4.webp":"art/characters/headwear/people/woman-light-bald-head-4.webp","wardrobe/woman-light-bald-head-5.webp":"art/characters/headwear/people/woman-light-bald-head-5.webp","wardrobe/woman-light-bald-leather.webp":"art/characters/headwear/people/woman-light-bald-leather.webp","wardrobe/woman-light-bald-none.webp":"art/characters/faces/people/woman-light-bald-none.webp","wardrobe/woman-light-bald-steel.webp":"art/characters/headwear/people/woman-light-bald-steel.webp","wardrobe/woman-light-bald-wool.webp":"art/characters/headwear/people/woman-light-bald-wool.webp","wardrobe/woman-light-braid-dojo-8.webp":"art/characters/headwear/people/woman-light-braid-dojo-8.webp","wardrobe/woman-light-braid-head-4.webp":"art/characters/headwear/people/woman-light-braid-head-4.webp","wardrobe/woman-light-braid-head-5.webp":"art/characters/headwear/people/woman-light-braid-head-5.webp","wardrobe/woman-light-braid-leather.webp":"art/characters/headwear/people/woman-light-braid-leather.webp","wardrobe/woman-light-braid-none.webp":"art/characters/hair/people/woman-light-braid-none.webp","wardrobe/woman-light-braid-steel.webp":"art/characters/headwear/people/woman-light-braid-steel.webp","wardrobe/woman-light-braid-wool.webp":"art/characters/headwear/people/woman-light-braid-wool.webp","wardrobe/woman-light-gathered-dojo-8.webp":"art/characters/headwear/people/woman-light-gathered-dojo-8.webp","wardrobe/woman-light-gathered-head-4.webp":"art/characters/headwear/people/woman-light-gathered-head-4.webp","wardrobe/woman-light-gathered-head-5.webp":"art/characters/headwear/people/woman-light-gathered-head-5.webp","wardrobe/woman-light-gathered-leather.webp":"art/characters/headwear/people/woman-light-gathered-leather.webp","wardrobe/woman-light-gathered-none.webp":"art/characters/hair/people/woman-light-gathered-none.webp","wardrobe/woman-light-gathered-steel.webp":"art/characters/headwear/people/woman-light-gathered-steel.webp","wardrobe/woman-light-gathered-wool.webp":"art/characters/headwear/people/woman-light-gathered-wool.webp","wardrobe/woman-light-loose-dojo-8.webp":"art/characters/headwear/people/woman-light-loose-dojo-8.webp","wardrobe/woman-light-loose-head-4.webp":"art/characters/headwear/people/woman-light-loose-head-4.webp","wardrobe/woman-light-loose-head-5.webp":"art/characters/headwear/people/woman-light-loose-head-5.webp","wardrobe/woman-light-loose-leather.webp":"art/characters/headwear/people/woman-light-loose-leather.webp","wardrobe/woman-light-loose-none.webp":"art/characters/hair/people/woman-light-loose-none.webp","wardrobe/woman-light-loose-steel.webp":"art/characters/headwear/people/woman-light-loose-steel.webp","wardrobe/woman-light-loose-wool.webp":"art/characters/headwear/people/woman-light-loose-wool.webp","wardrobe/woman-light-shaggy-dojo-8.webp":"art/characters/headwear/people/woman-light-shaggy-dojo-8.webp","wardrobe/woman-light-shaggy-head-4.webp":"art/characters/headwear/people/woman-light-shaggy-head-4.webp","wardrobe/woman-light-shaggy-head-5.webp":"art/characters/headwear/people/woman-light-shaggy-head-5.webp","wardrobe/woman-light-shaggy-leather.webp":"art/characters/headwear/people/woman-light-shaggy-leather.webp","wardrobe/woman-light-shaggy-none.webp":"art/characters/hair/people/woman-light-shaggy-none.webp","wardrobe/woman-light-shaggy-steel.webp":"art/characters/headwear/people/woman-light-shaggy-steel.webp","wardrobe/woman-light-shaggy-wool.webp":"art/characters/headwear/people/woman-light-shaggy-wool.webp","wardrobe/woman-light-short-dojo-8.webp":"art/characters/headwear/people/woman-light-short-dojo-8.webp","wardrobe/woman-light-short-head-4.webp":"art/characters/headwear/people/woman-light-short-head-4.webp","wardrobe/woman-light-short-head-5.webp":"art/characters/headwear/people/woman-light-short-head-5.webp","wardrobe/woman-light-short-leather.webp":"art/characters/headwear/people/woman-light-short-leather.webp","wardrobe/woman-light-short-none.webp":"art/characters/hair/people/woman-light-short-none.webp","wardrobe/woman-light-short-steel.webp":"art/characters/headwear/people/woman-light-short-steel.webp","wardrobe/woman-light-short-wool.webp":"art/characters/headwear/people/woman-light-short-wool.webp","wardrobe/woman-standard-bald-dojo-8.webp":"art/characters/headwear/people/woman-standard-bald-dojo-8.webp","wardrobe/woman-standard-bald-head-1.webp":"art/characters/headwear/people/woman-standard-bald-head-1.webp","wardrobe/woman-standard-bald-head-3.webp":"art/characters/headwear/people/woman-standard-bald-head-3.webp","wardrobe/woman-standard-bald-head-4.webp":"art/characters/headwear/people/woman-standard-bald-head-4.webp","wardrobe/woman-standard-bald-head-5.webp":"art/characters/headwear/people/woman-standard-bald-head-5.webp","wardrobe/woman-standard-bald-leather.webp":"art/characters/headwear/people/woman-standard-bald-leather.webp","wardrobe/woman-standard-bald-none.webp":"art/characters/faces/people/woman-standard-bald-none.webp","wardrobe/woman-standard-bald-steel.webp":"art/characters/headwear/people/woman-standard-bald-steel.webp","wardrobe/woman-standard-bald-wool.webp":"art/characters/headwear/people/woman-standard-bald-wool.webp","wardrobe/woman-standard-braid-dojo-8.webp":"art/characters/headwear/people/woman-standard-braid-dojo-8.webp","wardrobe/woman-standard-braid-head-4.webp":"art/characters/headwear/people/woman-standard-braid-head-4.webp","wardrobe/woman-standard-braid-head-5.webp":"art/characters/headwear/people/woman-standard-braid-head-5.webp","wardrobe/woman-standard-braid-leather.webp":"art/characters/headwear/people/woman-standard-braid-leather.webp","wardrobe/woman-standard-braid-none.webp":"art/characters/hair/people/woman-standard-braid-none.webp","wardrobe/woman-standard-braid-steel.webp":"art/characters/headwear/people/woman-standard-braid-steel.webp","wardrobe/woman-standard-braid-wool.webp":"art/characters/headwear/people/woman-standard-braid-wool.webp","wardrobe/woman-standard-gathered-dojo-8.webp":"art/characters/headwear/people/woman-standard-gathered-dojo-8.webp","wardrobe/woman-standard-gathered-head-4.webp":"art/characters/headwear/people/woman-standard-gathered-head-4.webp","wardrobe/woman-standard-gathered-head-5.webp":"art/characters/headwear/people/woman-standard-gathered-head-5.webp","wardrobe/woman-standard-gathered-leather.webp":"art/characters/headwear/people/woman-standard-gathered-leather.webp","wardrobe/woman-standard-gathered-none.webp":"art/characters/hair/people/woman-standard-gathered-none.webp","wardrobe/woman-standard-gathered-steel.webp":"art/characters/headwear/people/woman-standard-gathered-steel.webp","wardrobe/woman-standard-gathered-wool.webp":"art/characters/headwear/people/woman-standard-gathered-wool.webp","wardrobe/woman-standard-loose-dojo-8.webp":"art/characters/headwear/people/woman-standard-loose-dojo-8.webp","wardrobe/woman-standard-loose-head-4.webp":"art/characters/headwear/people/woman-standard-loose-head-4.webp","wardrobe/woman-standard-loose-head-5.webp":"art/characters/headwear/people/woman-standard-loose-head-5.webp","wardrobe/woman-standard-loose-leather.webp":"art/characters/headwear/people/woman-standard-loose-leather.webp","wardrobe/woman-standard-loose-none.webp":"art/characters/hair/people/woman-standard-loose-none.webp","wardrobe/woman-standard-loose-steel.webp":"art/characters/headwear/people/woman-standard-loose-steel.webp","wardrobe/woman-standard-loose-wool.webp":"art/characters/headwear/people/woman-standard-loose-wool.webp","wardrobe/woman-standard-shaggy-dojo-8.webp":"art/characters/headwear/people/woman-standard-shaggy-dojo-8.webp","wardrobe/woman-standard-shaggy-head-4.webp":"art/characters/headwear/people/woman-standard-shaggy-head-4.webp","wardrobe/woman-standard-shaggy-head-5.webp":"art/characters/headwear/people/woman-standard-shaggy-head-5.webp","wardrobe/woman-standard-shaggy-leather.webp":"art/characters/headwear/people/woman-standard-shaggy-leather.webp","wardrobe/woman-standard-shaggy-none.webp":"art/characters/hair/people/woman-standard-shaggy-none.webp","wardrobe/woman-standard-shaggy-steel.webp":"art/characters/headwear/people/woman-standard-shaggy-steel.webp","wardrobe/woman-standard-shaggy-wool.webp":"art/characters/headwear/people/woman-standard-shaggy-wool.webp","wardrobe/woman-standard-short-dojo-8.webp":"art/characters/headwear/people/woman-standard-short-dojo-8.webp","wardrobe/woman-standard-short-head-4.webp":"art/characters/headwear/people/woman-standard-short-head-4.webp","wardrobe/woman-standard-short-head-5.webp":"art/characters/headwear/people/woman-standard-short-head-5.webp","wardrobe/woman-standard-short-leather.webp":"art/characters/headwear/people/woman-standard-short-leather.webp","wardrobe/woman-standard-short-none.webp":"art/characters/hair/people/woman-standard-short-none.webp","wardrobe/woman-standard-short-steel.webp":"art/characters/headwear/people/woman-standard-short-steel.webp","wardrobe/woman-standard-short-wool.webp":"art/characters/headwear/people/woman-standard-short-wool.webp","art/shields/iron-N.webp":"art/characters/weapons/shield29/iron-N.webp","art/shields/iron-SW.webp":"art/characters/weapons/shield29/iron-SW.webp","art/shields/kite-N.webp":"art/characters/weapons/shield29/kite-N.webp","art/shields/kite-SW.webp":"art/characters/weapons/shield29/kite-SW.webp","art/shields/tower-N.webp":"art/characters/weapons/shield29/tower-N.webp","art/shields/tower-SW.webp":"art/characters/weapons/shield29/tower-SW.webp","art/shields/wooden-N.webp":"art/characters/weapons/shield29/wooden-N.webp","art/shields/wooden-SW.webp":"art/characters/weapons/shield29/wooden-SW.webp","plate/gothic-m-cut.webp":"art/characters/armor/cloth/gothic-m-cut.webp","plate/gothic-turn.webp":"art/characters/armor/cloth/gothic-turn.webp","plate/milanese-m-cut.webp":"art/characters/armor/cloth/milanese-m-cut.webp","plate/milanese-turn.webp":"art/characters/armor/cloth/milanese-turn.webp","plate/plate-m-cut.webp":"art/characters/armor/cloth/plate-m-cut.webp","plate/plate-turn.webp":"art/characters/armor/cloth/plate-turn.webp","plate/sunburst-m-cut.webp":"art/characters/armor/cloth/sunburst-m-cut.webp","plate/sunburst-turn.webp":"art/characters/armor/cloth/sunburst-turn.webp","wardrobe/chain-doll.webp":"art/characters/portraits/cloth/chain-doll.webp","wardrobe/chain-m-cut.webp":"art/characters/armor/cloth/chain-m-cut.webp","wardrobe/chain-turn.webp":"art/characters/armor/cloth/chain-turn.webp","wardrobe/chain-w-cut.webp":"art/characters/armor/cloth/chain-w-cut.webp","wardrobe/courier-m-cut.webp":"art/characters/clothing/cloth/courier-m-cut.webp","wardrobe/courier-turn.webp":"art/characters/clothing/cloth/courier-turn.webp","wardrobe/courier-w-cut.webp":"art/characters/clothing/cloth/courier-w-cut.webp","wardrobe/death-m-cut.webp":"art/characters/clothing/cloth/death-m-cut.webp","wardrobe/death-turn.webp":"art/characters/clothing/cloth/death-turn.webp","wardrobe/death-w-cut.webp":"art/characters/clothing/cloth/death-w-cut.webp","wardrobe/embroidered-m-cut.webp":"art/characters/clothing/cloth/embroidered-m-cut.webp","wardrobe/embroidered-turn.webp":"art/characters/clothing/cloth/embroidered-turn.webp","wardrobe/embroidered-w-cut.webp":"art/characters/clothing/cloth/embroidered-w-cut.webp","wardrobe/gothic-doll.webp":"art/characters/portraits/cloth/gothic-doll.webp","wardrobe/gothic-w-cut.webp":"art/characters/armor/cloth/gothic-w-cut.webp","wardrobe/hands0.webp":"art/characters/accessories/people/hands0.webp","wardrobe/hands1.webp":"art/characters/accessories/people/hands1.webp","wardrobe/hood-m-cut.webp":"art/characters/clothing/cloth/hood-m-cut.webp","wardrobe/hood-turn.webp":"art/characters/clothing/cloth/hood-turn.webp","wardrobe/hood-w-cut.webp":"art/characters/clothing/cloth/hood-w-cut.webp","wardrobe/leather-doll.webp":"art/characters/portraits/cloth/leather-doll.webp","wardrobe/leather-m-cut.webp":"art/characters/armor/cloth/leather-m-cut.webp","wardrobe/leather-turn.webp":"art/characters/armor/cloth/leather-turn.webp","wardrobe/leather-w-cut.webp":"art/characters/armor/cloth/leather-w-cut.webp","wardrobe/milanese-doll.webp":"art/characters/portraits/cloth/milanese-doll.webp","wardrobe/milanese-w-cut.webp":"art/characters/armor/cloth/milanese-w-cut.webp","wardrobe/plate-doll.webp":"art/characters/portraits/cloth/plate-doll.webp","wardrobe/plate-w-cut.webp":"art/characters/armor/cloth/plate-w-cut.webp","wardrobe/robe-m-cut.webp":"art/characters/clothing/cloth/robe-m-cut.webp","wardrobe/robe-turn.webp":"art/characters/clothing/cloth/robe-turn.webp","wardrobe/robe-w-cut.webp":"art/characters/clothing/cloth/robe-w-cut.webp","wardrobe/studded-doll.webp":"art/characters/portraits/cloth/studded-doll.webp","wardrobe/studded-m-cut.webp":"art/characters/armor/cloth/studded-m-cut.webp","wardrobe/studded-turn.webp":"art/characters/armor/cloth/studded-turn.webp","wardrobe/studded-w-cut.webp":"art/characters/armor/cloth/studded-w-cut.webp","wardrobe/sunburst-doll.webp":"art/characters/portraits/cloth/sunburst-doll.webp","wardrobe/sunburst-w-cut.webp":"art/characters/armor/cloth/sunburst-w-cut.webp","wardrobe/tunic-doll.webp":"art/characters/portraits/cloth/tunic-doll.webp","wardrobe/tunic-m-cut.webp":"art/characters/clothing/cloth/tunic-m-cut.webp","wardrobe/tunic-turn.webp":"art/characters/clothing/cloth/tunic-turn.webp","wardrobe/tunic-w-cut.webp":"art/characters/clothing/cloth/tunic-w-cut.webp","wardrobe/work-m-cut.webp":"art/characters/clothing/cloth/work-m-cut.webp","wardrobe/work-turn.webp":"art/characters/clothing/cloth/work-turn.webp","wardrobe/work-w-cut.webp":"art/characters/clothing/cloth/work-w-cut.webp","named/aurel-dunn":"art/characters/bodies/named/images/turn-aurel-dunn.webp","named/bram-tull":"art/characters/bodies/named/images/turn-bram-tull.webp","named/brick-dorran":"art/characters/bodies/named/images/turn-brick-dorran.webp","named/clara-penn":"art/characters/bodies/named/images/turn-clara-penn.webp","named/dregan-vosk":"art/characters/bodies/named/images/turn-dregan-vosk.webp","named/gus-harrow":"art/characters/bodies/named/images/turn-gus-harrow.webp","named/hob-sedge":"art/characters/bodies/named/images/turn-hob-sedge.webp","named/kit-spindle":"art/characters/bodies/named/images/turn-kit-spindle.webp","named/master-ilgrave":"art/characters/bodies/named/images/turn-master-ilgrave.webp","named/nym-sable":"art/characters/bodies/named/images/turn-nym-sable.webp","named/old-pell-marrow":"art/characters/bodies/named/images/turn-old-pell-marrow.webp","named/orrin-dusk":"art/characters/bodies/named/images/turn-orrin-dusk.webp","named/oswin-gale":"art/characters/bodies/named/images/turn-oswin-gale.webp","named/percy-nib":"art/characters/bodies/named/images/turn-percy-nib.webp","named/petra-voss":"art/characters/bodies/named/images/turn-petra-voss.webp","named/reid-wagner":"art/characters/bodies/named/images/turn-reid-wagner.webp","named/scrivener-hale-quarto":"art/characters/bodies/named/images/turn-scrivener-hale-quarto.webp","named/tamsin-mariner":"art/characters/bodies/named/images/turn-tamsin-mariner.webp","named/tamsin":"art/characters/bodies/named/images/turn-tamsin.webp","named/varrick-stone":"art/characters/bodies/named/images/turn-varrick-stone.webp","named/ysolt-karn":"art/characters/bodies/named/images/turn-ysolt-karn.webp","folio/cloth/royal-turn.webp":"art/characters/clothing/cloth/royal-turn.webp","folio/cloth/royal-m1.webp":"art/characters/clothing/cloth/royal-m1.webp","folio/cloth/royal-m2.webp":"art/characters/clothing/cloth/royal-m2.webp","folio/cloth/royal-w1.webp":"art/characters/clothing/cloth/royal-w1.webp","folio/cloth/royal-w2.webp":"art/characters/clothing/cloth/royal-w2.webp","folio/cloth/silk-turn.webp":"art/characters/clothing/cloth/silk-turn.webp","folio/cloth/cape-m1.webp":"art/characters/clothing/cloth/cape-m1.webp","folio/cloth/cape-m2.webp":"art/characters/clothing/cloth/cape-m2.webp","folio/cloth/cape-w1.webp":"art/characters/clothing/cloth/cape-w1.webp","folio/cloth/cape-w2.webp":"art/characters/clothing/cloth/cape-w2.webp","folio/cloth/travelling-turn.webp":"art/characters/clothing/cloth/travelling-turn.webp","folio/cloth/mist-w1.webp":"art/characters/clothing/cloth/mist-w1.webp","folio/cloth/wool-turn.webp":"art/characters/clothing/cloth/wool-turn.webp","folio/cloth/mark-turn.webp":"art/characters/clothing/cloth/mark-turn.webp","folio/cloth/mark-m1.webp":"art/characters/clothing/cloth/mark-m1.webp","folio/cloth/mark-m2.webp":"art/characters/clothing/cloth/mark-m2.webp","folio/cloth/mark-w1.webp":"art/characters/clothing/cloth/mark-w1.webp","folio/cloth/mark-w2.webp":"art/characters/clothing/cloth/mark-w2.webp","folio/cloth/kraken-turn.webp":"art/characters/clothing/cloth/kraken-turn.webp","folio/cloth/road-turn.webp":"art/characters/clothing/cloth/road-turn.webp","folio/cloth/scribe-turn.webp":"art/characters/clothing/cloth/scribe-turn.webp","folio/cloth/storm-turn.webp":"art/characters/clothing/cloth/storm-turn.webp"};
async function bitmap(source){
 if(!Object.hasOwn(artPaths,source))throw Error('Unknown painting '+source);
 return decodeArt(artPaths[source])
}
let resumed=0;
async function yieldToPage(){
 if(!local)return;
 if(self.stopped)throw Error('Stopped');
 if(performance.now()-resumed>5){await new Promise(r=>setTimeout(r,0));resumed=performance.now()}
}


// Reuse the readback surfaces. The first read on a canvas can have to wait
// for the entire scene to finish compositing. Keep cached patches in arrays,
// and reuse scratch only within a synchronous paint (never across a yield).
function workspace(minW=0,minH=0){
 const c=document.createElement('canvas');
 const g=c.getContext('2d',{willReadFrequently:true});
 return (w,h)=>{
  w=Math.max(minW,w);h=Math.max(minH,h);
  if(c.width<w)c.width=Math.ceil(w/64)*64;
  if(c.height<h)c.height=Math.ceil(h/64)*64;
  g.resetTransform();g.globalAlpha=1;g.globalCompositeOperation='source-over';
  g.clearRect(0,0,c.width,c.height);
  return g
 }
}
const stampPixels=workspace(384,448);
function patchImage(g,tile,x,y,w,h){
 const ctx=stampPixels(tile.width,tile.height);
 ctx.putImageData(tile,0,0);
 g.drawImage(ctx.canvas,0,0,tile.width,tile.height,x,y,w,h)
}
const readTexture=workspace(256,256),fitMask=workspace(192,192),composite=workspace(576,576);
const modelFull=workspace(256,640),modelHalf=workspace(128,320),swatchBrush=workspace(512,320);
let started=false;
async function warmBrushes(){
 if(started)return;
 // Start the first read early in a worker. A page fallback stays demand-driven.
 for(const brush of [stampPixels,modelFull,modelHalf,fitMask,swatchBrush,composite,...Interleave.brushes,...Gait.brushes]){
  await checkpoint();
  const g=brush(3,3);g.fillRect(0,0,1,1);g.getImageData(0,0,1,1);
 }
 started=true
}


const nativeTracks={"Plate72/m-descent":[[[-27,-1508,-29,-1368,-16,-916,47],[-27,-1508,-26,-1368,-19,-901,29],[-27,-1488,-27,-1348,-11,-881,24],[-20,-1471,-20,-1331,-22,-856,-11],[-32,-1465,-26,-1325,-19,-869,3],[-19,-1465,-11,-1325,-6,-884,15],[-13,-1471,-3,-1331,-17,-877,25],[36,-1471,38,-1331,37,-872,-10],[36,-1491,40,-1351,94,-866,-7,[[87,-1627,127,-1647,193,-1613,233,-1560,227,-1426,174,-1426,153,-1513,133,-1573]]],[47,-1465,50,-1325,116,-871,-49],[32,-1458,38,-1318,88,-866,-46],[31,-1445,36,-1305,105,-852,-95],[25,-1498,26,-1358,38,-898,-20],[0,-1511,-2,-1371,7,-906,14]],[[33,-1499,18,-1359,-2,-915,39],[36,-1499,15,-1359,-30,-911,48],[16,-1464,-6,-1324,-15,-876,72],[-12,-1457,-27,-1317,-41,-864,33],[20,-1484,7,-1344,36,-854,33,[[94,-1647,180,-1660,327,-1487,380,-1386,327,-1267,140,-1233,206,-1353,206,-1453],[-100,-1287,-60,-1320,7,-1353,80,-1367,133,-1327,153,-1274,146,-1226,73,-1153,-67,-1173]]],[142,-1444,131,-1304,88,-865,52],[185,-1444,185,-1304,137,-858,29],[253,-1435,256,-1295,174,-850,32],[319,-1438,316,-1298,198,-851,78],[397,-1418,381,-1278,275,-836,67],[383,-1392,372,-1252,300,-820,28],[378,-1386,364,-1246,283,-817,50],[187,-1467,174,-1327,128,-891,-1],[73,-1480,56,-1340,11,-913,35]],[[85,-1469,62,-1329,20,-880,-189],[90,-1461,57,-1321,0,-868,-85],[56,-1411,22,-1271,39,-819,33,[[17,-1339,45,-1353,92,-1353,140,-1319,140,-1251,99,-1224,92,-1094,17,-1094,31,-1237,17,-1264]]],[54,-1399,20,-1259,31,-803,59,[[-37,-1414,-17,-1455,24,-1468,58,-1462,92,-1421,92,-1373,85,-1326,126,-1122,-17,-1122,4,-1326,-30,-1360]]],[86,-1386,56,-1246,85,-805,19,[[-233,-1538,-127,-1631,5,-1499,130,-1340,163,-1307,176,-1254,143,-1208,97,-1188,-74,-1129,-68,-1268,11,-1307]]],[172,-1391,160,-1251,137,-809,74,[[124,-1551,137,-1591,209,-1598,269,-1558,282,-1505,341,-1380,361,-1261,295,-1202,209,-1136,-15,-1129,-15,-1202,38,-1268,97,-1287,216,-1268,216,-1386,196,-1459,163,-1492]]],[332,-1364,308,-1224,226,-803,21],[374,-1339,362,-1199,208,-781,103],[376,-1342,377,-1202,222,-775,97],[405,-1312,407,-1172,253,-765,103],[378,-1327,389,-1187,232,-760,68],[372,-1346,379,-1206,232,-781,33],[282,-1425,252,-1285,183,-858,-4],[181,-1467,139,-1327,114,-888,36]],[[79,-1464,64,-1324,66,-862,1],[39,-1477,26,-1337,20,-865,57],[24,-1467,8,-1327,9,-853,71],[10,-1464,-4,-1324,0,-844,19],[32,-1396,19,-1256,34,-794,57],[131,-1350,118,-1210,126,-783,67],[178,-1353,170,-1213,157,-769,42,[[93,-1340,120,-1400,174,-1420,220,-1400,220,-1333,207,-1300,200,-1133,47,-1093,100,-1294]]],[206,-1327,205,-1187,180,-754,41],[238,-1278,237,-1138,154,-732,123],[268,-1255,263,-1115,129,-712,107],[274,-1233,270,-1093,139,-696,158],[260,-1227,256,-1087,120,-708,98],[150,-1353,137,-1213,-16,-815,281],[72,-1425,57,-1285,56,-855,-7]],[[-17,-1473,-4,-1333,-13,-872,19],[-2,-1473,5,-1333,11,-870,-16],[-3,-1454,4,-1314,4,-846,-24],[-23,-1437,-13,-1297,-17,-826,34],[-21,-1390,-14,-1250,-2,-798,-50],[-16,-1399,-15,-1259,10,-781,-67],[-3,-1344,-9,-1204,0,-753,-29],[-50,-1308,-48,-1168,-43,-722,22],[-53,-1306,-52,-1166,-52,-740,-14],[-54,-1278,-55,-1138,-123,-734,69],[-66,-1268,-64,-1128,-138,-726,23],[-66,-1272,-63,-1132,-104,-740,-18],[-47,-1394,-42,-1254,-40,-810,-1],[-23,-1454,-15,-1314,-19,-875,2]],[[-79,-1470,-52,-1330,-49,-871,-89],[-100,-1467,-63,-1327,-72,-860,-55],[-82,-1454,-43,-1314,-60,-852,-56],[-71,-1435,-35,-1295,-60,-839,-84],[-92,-1426,-61,-1286,-64,-790,36],[-182,-1404,-161,-1264,-126,-795,-49],[-202,-1395,-198,-1255,-134,-781,-85],[-275,-1360,-272,-1220,-206,-750,2],[-338,-1342,-330,-1202,-234,-746,2],[-389,-1336,-375,-1196,-274,-751,-2],[-391,-1325,-378,-1185,-279,-746,-17],[-388,-1325,-371,-1185,-284,-743,-44],[-200,-1426,-184,-1286,-172,-815,-37],[-120,-1486,-91,-1346,-80,-882,-59]],[[-146,-1477,-108,-1337,-64,-895,-113],[-126,-1480,-84,-1340,-50,-885,-63],[-96,-1461,-51,-1321,-57,-867,-58],[-68,-1471,-31,-1331,-41,-852,26],[-97,-1450,-64,-1310,-93,-833,-59],[-272,-1450,-235,-1310,-197,-832,-7,[[-554,-1420,-400,-1660,-300,-1660,-327,-1580,-387,-1534,-420,-1473,-433,-1366,-466,-1340]]],[-299,-1412,-282,-1272,-241,-837,25],[-397,-1393,-380,-1253,-260,-819,-67],[-434,-1387,-421,-1247,-273,-795,-109],[-464,-1390,-451,-1250,-293,-802,-47],[-478,-1387,-463,-1247,-336,-802,-30],[-480,-1380,-460,-1240,-342,-804,19],[-272,-1464,-245,-1324,-135,-880,-105],[-172,-1480,-132,-1340,-83,-910,-57]],[[-127,-1494,-100,-1354,-9,-906,-70],[-123,-1491,-89,-1351,-22,-897,-69],[-121,-1491,-81,-1351,-28,-878,6],[-93,-1484,-58,-1344,-17,-853,-49],[-79,-1431,-54,-1291,-55,-837,-23],[-184,-1434,-157,-1294,-91,-853,-52],[-215,-1464,-198,-1324,-128,-856,3],[-273,-1457,-255,-1317,-113,-856,-70],[-309,-1450,-290,-1310,-115,-847,-33],[-330,-1461,-310,-1321,-117,-860,-87],[-360,-1437,-334,-1297,-103,-846,-66],[-343,-1432,-318,-1292,-97,-855,-64],[-182,-1477,-161,-1337,-31,-894,-86],[-150,-1481,-116,-1341,-27,-904,-58]]],"Plate72/w-descent":[[[-27,-1443,-28,-1313,-12,-830,-42,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[-5,-1443,-9,-1313,7,-823,-52,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[-17,-1403,-18,-1273,-19,-807,-10,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[-49,-1383,-41,-1253,-44,-805,-67,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[-20,-1363,-17,-1233,-20,-773,-1,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[4,-1380,6,-1250,-13,-784,13,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[-14,-1380,-4,-1250,-29,-780,-10,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[10,-1378,18,-1248,9,-772,5,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[50,-1380,50,-1250,51,-787,-80,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[47,-1378,49,-1248,90,-794,-53,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[48,-1363,49,-1233,103,-791,-81,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[22,-1360,29,-1230,82,-796,-43,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[15,-1424,18,-1294,20,-823,-11,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]],[-5,-1424,-5,-1294,-2,-842,-30,[],[-207,-98,218,-98,253,167,195,368,92,466,-75,500,-195,443,-236,264]]],[[59,-1396,38,-1266,-9,-825,43,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[50,-1401,27,-1271,-3,-824,-9,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[48,-1382,19,-1252,-17,-802,-25,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[34,-1387,9,-1257,-21,-800,-31,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[81,-1382,54,-1252,-4,-792,16,[[-138,-1164,-77,-1264,-10,-1287,51,-1287,68,-1259,157,-1292,179,-1331,134,-1409,79,-1476,157,-1520,296,-1353,352,-1253,240,-1159,12,-1075]],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[121,-1354,114,-1224,36,-812,36,[[43,-1164,59,-1248,98,-1275,154,-1298,226,-1292,271,-1270,327,-1275,282,-1442,221,-1476,237,-1543,388,-1526,466,-1203,315,-1047,65,-1047]],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[137,-1365,146,-1235,61,-797,35,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[189,-1343,203,-1213,111,-779,54,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[290,-1346,289,-1216,144,-775,112,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[333,-1348,328,-1218,197,-782,118,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[319,-1335,318,-1205,200,-768,42,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[293,-1329,295,-1199,187,-762,67,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[159,-1379,151,-1249,90,-820,28,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]],[70,-1415,54,-1285,23,-852,-22,[],[-334,-50,111,-100,178,0,161,156,45,206,-84,351,-212,462,-334,423,-384,278]]],[[51,-1392,37,-1262,44,-846,-138,[],[-332,-50,89,-83,188,50,138,166,22,172,-89,249,-138,360,-172,448,-326,470,-360,415]],[35,-1373,16,-1243,3,-835,-100,[],[-332,-50,89,-83,188,50,138,166,22,172,-89,249,-138,360,-172,448,-326,470,-360,415]],[14,-1340,-8,-1210,-1,-781,30,[[-45,-1248,-23,-1270,5,-1287,38,-1281,77,-1265,82,-1209,88,-1121,93,-1054,-34,-1054,-34,-1171],[-255,-1165,-145,-1215,-101,-1226,-62,-1220,-40,-1204,-34,-1132,-123,-1065,-233,-1099]],[-277,-44,-33,-50,77,105,83,133,-277,149]],[9,-1320,-12,-1190,-9,-768,80,[[-89,-1331,-56,-1375,10,-1375,60,-1353,71,-1320,54,-1248,77,-1049,-73,-1054,-45,-1193,-51,-1254,-84,-1281],[-255,-1182,-206,-1220,-150,-1237,-117,-1226,-78,-1204,-51,-1176,-73,-1032,-250,-1049]],[-232,-44,28,-50,55,133,-77,149,-133,111,-166,100,-249,149]],[60,-1362,36,-1232,71,-782,52,[[-222,-1525,-56,-1525,-29,-1469,-1,-1431,82,-1342,121,-1314,160,-1287,160,-1231,137,-1187,77,-1160,-34,-1154,-73,-1176,-156,-1182,-272,-1193,-255,-1320,-156,-1320,-95,-1314,-67,-1303,-40,-1292,-84,-1381,-184,-1458]],[-111,-122,6,-155,133,-61,89,116,17,138,-77,72,-188,50]],[144,-1353,137,-1223,128,-766,70,[[38,-1508,204,-1508,270,-1381,342,-1198,353,-1093,309,-1027,182,-1021,54,-1038,-123,-1021,-145,-1143,-51,-1209,-1,-1237,54,-1243,99,-1226,143,-1209,193,-1215,176,-1298,165,-1364]],[-232,61,-111,-89,0,-144,22,89,11,133,-94,77,-194,94]],[242,-1298,236,-1168,180,-758,117,[],[-332,-50,89,-83,188,50,138,166,22,172,-89,249,-138,360,-172,448,-326,470,-360,415]],[327,-1276,322,-1146,177,-726,166,[],[-332,-50,89,-83,188,50,138,166,22,172,-89,249,-138,360,-172,448,-326,470,-360,415]],[386,-1290,379,-1160,251,-753,127,[],[-260,-94,89,-55,172,105,122,172,-39,221,-149,349,-227,459,-349,432,-354,332,-321,188]],[379,-1290,381,-1160,214,-749,106,[],[-260,-94,89,-55,172,105,122,172,-39,221,-149,349,-227,459,-349,432,-354,332,-321,188]],[435,-1279,425,-1149,266,-746,119,[],[-260,-94,89,-55,172,105,122,172,-39,221,-149,349,-227,459,-349,432,-354,332,-321,188]],[470,-1284,446,-1154,289,-733,89,[],[-260,-94,89,-55,172,105,122,172,-39,221,-149,349,-227,459,-349,432,-354,332,-321,188]],[217,-1370,201,-1240,138,-821,-9,[],[-260,-94,89,-55,172,105,122,172,-39,221,-149,349,-227,459,-349,432,-354,332,-321,188]],[95,-1403,74,-1273,51,-854,-103,[],[-332,-50,89,-83,188,50,138,166,22,172,-89,249,-138,360,-172,448,-326,470,-360,415]]],[[79,-1423,63,-1293,28,-845,17,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[61,-1417,43,-1287,6,-846,62,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[24,-1400,8,-1270,-19,-822,85,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[0,-1377,-11,-1247,-12,-795,4,[[-277,-1443,-190,-1466,-144,-1432,-132,-1380,-121,-1316,-86,-1177,-242,-1120]],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[53,-1360,35,-1230,27,-780,49,[[-268,-1513,-158,-1518,-48,-1357,-48,-1252,-153,-1102,-285,-1247]],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[152,-1340,132,-1210,120,-782,65,[[-173,-1489,-46,-1495,58,-1264,58,-1195,-22,-1073,-190,-1096]],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[183,-1325,171,-1195,149,-759,-13,[[125,-1333,160,-1368,206,-1368,252,-1345,252,-1281,229,-1241,194,-1056,50,-1067,119,-1218]],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[222,-1261,213,-1131,163,-724,-9,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[238,-1238,233,-1108,138,-697,-59,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[235,-1221,235,-1091,113,-691,42,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[271,-1209,263,-1079,138,-682,35,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[280,-1198,267,-1068,156,-685,22,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[152,-1354,137,-1224,27,-798,64,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]],[97,-1406,76,-1276,69,-832,29,[],[-329,-40,139,-104,254,110,202,231,75,272,6,220,-98,266,-208,410,-335,393,-422,266]]],[[29,-1403,30,-1273,7,-839,50],[25,-1391,25,-1261,-7,-819,22],[25,-1380,25,-1250,10,-797,23],[0,-1369,5,-1239,4,-787,59],[14,-1347,12,-1217,16,-763,81],[-11,-1336,-11,-1206,4,-766,7],[2,-1325,-5,-1195,6,-757,5],[-41,-1259,-41,-1129,-34,-702,28],[-58,-1227,-56,-1097,-56,-674,-61],[-58,-1183,-58,-1053,-142,-691,-49],[-62,-1193,-60,-1063,-136,-696,-46],[-58,-1172,-56,-1042,-141,-684,-63],[-25,-1293,-26,-1163,-36,-769,98],[0,-1392,2,-1262,-14,-836,16]],[[-56,-1395,-36,-1265,-64,-825,122,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-66,-1395,-38,-1265,-78,-826,163,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-52,-1391,-21,-1261,-6,-813,-186,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-73,-1378,-38,-1248,-41,-787,-108,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-99,-1367,-67,-1237,-62,-752,-114,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-172,-1306,-152,-1176,-124,-742,-19,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-241,-1283,-224,-1153,-214,-709,54,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-289,-1252,-278,-1122,-240,-689,136,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-327,-1226,-317,-1096,-224,-676,30,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-372,-1223,-357,-1093,-255,-680,-12,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-373,-1207,-359,-1077,-274,-671,34,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-388,-1194,-366,-1064,-300,-666,38,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-181,-1350,-168,-1220,-136,-799,-3,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]],[-105,-1410,-80,-1280,-52,-832,5,[],[362,-44,-153,-114,-280,121,-222,254,-83,299,-6,242,108,292,229,451,369,432,464,292]]],[[-111,-1388,-82,-1258,-8,-840,71,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-76,-1385,-47,-1255,-16,-828,96,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-41,-1376,-12,-1246,-10,-796,44,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-46,-1370,-15,-1240,-18,-773,-34,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-87,-1358,-57,-1228,-55,-771,-40,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-235,-1345,-205,-1215,-158,-775,55,[[-466,-1498,-345,-1537,-249,-1543,-249,-1454,-339,-1428,-351,-1377,-358,-1282,-402,-1288,-428,-1352]],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-307,-1315,-285,-1185,-227,-783,38,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-398,-1305,-376,-1175,-239,-764,-44,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-449,-1271,-426,-1141,-244,-748,-127,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-465,-1267,-446,-1137,-240,-755,-107,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-492,-1252,-468,-1122,-303,-745,-215,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-483,-1242,-456,-1112,-269,-751,-138,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-229,-1354,-210,-1224,-71,-833,16,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]],[-125,-1379,-97,-1249,-25,-843,15,[],[383,-57,-102,-96,-217,57,-159,191,-26,198,102,287,159,414,198,516,376,542,414,478]]],[[-126,-1430,-98,-1300,-19,-844,12,[],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]],[-114,-1433,-83,-1303,-23,-847,-19,[],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]],[-104,-1408,-69,-1278,-35,-809,7,[],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]],[-126,-1386,-84,-1256,-35,-805,-20,[],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]],[-147,-1346,-106,-1216,-76,-791,23,[],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]],[-222,-1361,-185,-1231,-116,-790,20,[],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]],[-223,-1387,-202,-1257,-158,-809,-57,[[-334,-1610,-35,-1610,-67,-1312,-110,-1417,-166,-1480,-234,-1492,-303,-1517]],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]],[-313,-1399,-282,-1269,-164,-803,2,[[-548,-1635,-368,-1641,-337,-1498,-368,-1473,-405,-1436,-405,-1312,-468,-1393]],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]],[-303,-1367,-282,-1237,-159,-813,13,[[-586,-1427,-441,-1360,-417,-1276,-393,-1216,-393,-1149,-562,-1083,-634,-1246]],[362,-54,-121,-109,-193,0,-175,169,-48,223,90,380,229,501,362,458,416,302]],[-327,-1373,-304,-1243,-128,-822,-66,[],[362,-54,-121,-109,-193,0,-175,169,-48,223,90,380,229,501,362,458,416,302]],[-360,-1379,-330,-1249,-134,-820,-62,[],[362,-54,-121,-109,-193,0,-175,169,-48,223,90,380,229,501,362,458,416,302]],[-386,-1367,-347,-1237,-181,-817,-69,[],[362,-54,-121,-109,-193,0,-175,169,-48,223,90,380,229,501,362,458,416,302]],[-263,-1405,-220,-1275,-126,-849,-12,[],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]],[-210,-1426,-160,-1296,-93,-862,-82,[],[373,-56,-124,-112,-199,0,-180,174,-50,230,93,392,236,516,373,472,429,311]]]],"Plate72/m-short":[[[-32,-1565,-32,-1425,-6,-939,-28],[-36,-1565,-35,-1425,-15,-931,-38],[-44,-1551,-41,-1411,-28,-932,23],[-55,-1524,-49,-1384,-33,-900,-60],[-46,-1524,-42,-1384,-31,-903,-21],[-42,-1524,-36,-1384,-29,-899,15],[-22,-1537,-18,-1397,4,-914,-48],[-12,-1537,-6,-1397,7,-907,-30],[-9,-1538,1,-1398,13,-913,3],[25,-1538,29,-1398,54,-916,-65],[31,-1538,33,-1398,66,-917,-4],[14,-1527,17,-1387,31,-913,-18],[-10,-1527,-9,-1387,3,-912,10],[-64,-1538,-55,-1398,-24,-915,-36]],[[69,-1564,45,-1424,-6,-917,-16],[37,-1551,17,-1411,-2,-894,-41],[60,-1538,29,-1398,5,-891,-37],[34,-1511,5,-1371,-42,-860,78],[38,-1499,7,-1359,-41,-865,97],[47,-1485,24,-1345,-10,-857,-92],[97,-1499,74,-1359,25,-857,13],[153,-1499,136,-1359,62,-869,-9],[195,-1499,186,-1359,83,-879,27],[244,-1486,233,-1346,121,-872,1],[247,-1486,233,-1346,138,-865,58],[210,-1486,196,-1346,112,-874,-8],[162,-1486,133,-1346,70,-864,34],[91,-1512,63,-1372,24,-876,-18]],[[60,-1507,44,-1367,-17,-902,48],[38,-1500,21,-1360,-24,-895,31],[18,-1481,-1,-1341,-47,-869,78],[3,-1474,-19,-1334,33,-848,43],[-9,-1466,-30,-1326,0,-840,2,[[-33,-1234,-15,-1259,29,-1265,73,-1247,73,-1197,-52,-1197]]],[24,-1458,6,-1318,-4,-832,35],[82,-1450,65,-1310,21,-835,53],[179,-1449,161,-1309,67,-829,76],[234,-1447,224,-1307,114,-831,137],[282,-1449,272,-1309,149,-834,166],[284,-1440,271,-1300,154,-825,142],[276,-1453,254,-1313,143,-833,138],[146,-1489,127,-1349,63,-885,80],[75,-1494,56,-1354,16,-885,80]],[[135,-1475,106,-1335,87,-875,69],[86,-1476,65,-1336,43,-872,88],[86,-1475,60,-1335,19,-888,118],[65,-1475,39,-1335,23,-869,41],[60,-1461,33,-1321,12,-845,27],[44,-1449,28,-1309,18,-843,47],[89,-1449,70,-1309,52,-840,-1],[148,-1436,128,-1296,31,-853,127],[187,-1399,169,-1259,77,-823,194],[198,-1423,184,-1283,87,-833,176],[106,-1438,114,-1298,-18,-849,139],[105,-1410,108,-1270,-6,-831,144],[65,-1449,63,-1309,-42,-846,149],[49,-1464,41,-1324,-25,-869,174]],[[9,-1483,15,-1343,-11,-890,19],[-13,-1483,-2,-1343,-20,-888,8],[4,-1470,11,-1330,-8,-863,1],[-10,-1470,0,-1330,-10,-852,7],[0,-1457,7,-1317,-17,-841,10],[-11,-1444,-4,-1304,-19,-835,15],[-7,-1444,-4,-1304,-13,-838,22],[-16,-1418,-15,-1278,-27,-830,-32],[-16,-1431,-20,-1291,-39,-837,11],[-42,-1418,-42,-1278,-49,-827,36],[-38,-1406,-38,-1266,-42,-814,7],[-33,-1431,-31,-1291,-49,-836,50],[-41,-1458,-29,-1318,-40,-859,7],[-10,-1457,0,-1317,-19,-852,7]],[[-62,-1492,-39,-1352,-38,-890,144],[-41,-1493,-20,-1353,-38,-901,180],[-21,-1481,0,-1341,-34,-889,102],[-2,-1471,19,-1331,-29,-879,18],[-2,-1460,20,-1320,-6,-873,-68],[-32,-1459,-13,-1319,-31,-862,48],[-77,-1459,-59,-1319,-77,-861,108],[-133,-1448,-121,-1308,-103,-862,131],[-210,-1447,-197,-1307,-157,-847,94],[-248,-1425,-235,-1285,-179,-844,67],[-231,-1437,-221,-1297,-156,-850,98],[-201,-1437,-189,-1297,-126,-857,52],[-116,-1481,-99,-1341,-73,-885,74],[-59,-1503,-39,-1363,-32,-911,44]],[[-105,-1528,-77,-1388,-18,-925,-198],[-82,-1518,-54,-1378,-13,-906,-226],[-50,-1506,-22,-1366,-2,-906,-12],[-23,-1484,4,-1344,39,-889,21],[-20,-1483,8,-1343,32,-872,-49],[-55,-1483,-30,-1343,5,-872,2],[-105,-1496,-83,-1356,-45,-888,7],[-229,-1495,-198,-1355,-113,-895,-199],[-288,-1495,-264,-1355,-134,-906,-72],[-342,-1494,-317,-1354,-167,-918,-90],[-324,-1495,-301,-1355,-195,-905,-98],[-297,-1494,-270,-1354,-141,-918,-176],[-191,-1506,-161,-1366,-67,-916,-165],[-132,-1517,-99,-1377,-55,-907,-162]],[[-134,-1533,-105,-1393,-27,-923,-95],[-126,-1533,-95,-1393,-15,-926,-115],[-112,-1511,-79,-1371,-17,-905,-92],[-95,-1509,-62,-1369,-16,-897,-41],[-85,-1509,-52,-1369,3,-891,-73],[-101,-1509,-71,-1369,-20,-894,-168],[-112,-1510,-88,-1370,0,-899,-112],[-168,-1533,-143,-1393,-53,-946,-26],[-235,-1533,-205,-1393,-78,-937,-61],[-239,-1533,-215,-1393,-83,-943,-47],[-224,-1533,-202,-1393,-64,-925,-225],[-201,-1523,-180,-1383,-66,-934,-50],[-175,-1533,-146,-1393,-54,-953,-12],[-139,-1533,-109,-1393,-27,-934,-111]]],"Plate72/w-short":[[[-37,-1463,-35,-1333,-8,-900,-31],[-32,-1474,-31,-1344,-2,-895,-25],[-43,-1461,-39,-1331,-12,-882,-26],[-35,-1461,-33,-1331,-21,-876,-5],[-28,-1448,-28,-1318,-19,-860,-6],[-24,-1437,-22,-1307,-16,-866,7],[-22,-1449,-18,-1319,-12,-866,-10],[0,-1450,3,-1320,33,-868,-47],[14,-1451,18,-1321,53,-878,-31],[36,-1462,36,-1332,63,-878,-34],[20,-1438,24,-1308,53,-866,-31],[29,-1437,28,-1307,52,-872,-20],[1,-1438,-1,-1308,42,-868,-41],[3,-1450,-4,-1320,27,-876,-37]],[[59,-1478,37,-1348,-8,-900,55],[68,-1438,41,-1308,-4,-873,42],[48,-1414,21,-1284,-15,-865,14],[35,-1412,7,-1282,7,-868,-41],[37,-1412,8,-1282,5,-860,21],[48,-1401,25,-1271,27,-867,-71],[85,-1425,65,-1295,17,-871,58],[171,-1426,148,-1296,74,-850,96],[209,-1451,194,-1321,102,-880,113],[252,-1464,236,-1334,135,-884,136],[251,-1412,233,-1282,139,-852,73],[202,-1427,187,-1297,110,-863,86],[157,-1452,128,-1322,63,-884,101],[86,-1451,60,-1321,10,-882,116]],[[87,-1467,64,-1337,37,-853,113,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[76,-1453,50,-1323,32,-850,83,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[48,-1442,22,-1312,-22,-850,105,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[61,-1405,26,-1275,48,-839,-84,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[46,-1425,13,-1295,28,-845,31,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[68,-1394,40,-1264,68,-826,-44,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[113,-1354,88,-1224,33,-820,121,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[215,-1343,187,-1213,107,-804,83,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[224,-1352,213,-1222,84,-813,77,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[229,-1354,228,-1224,100,-806,110,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[233,-1349,229,-1219,105,-803,106,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[253,-1354,234,-1224,126,-820,49,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[154,-1411,132,-1281,94,-845,40,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[121,-1414,91,-1284,54,-876,105,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]]],[[83,-1424,66,-1294,3,-874,164],[84,-1399,63,-1269,3,-839,-22],[59,-1386,39,-1256,-37,-840,35],[44,-1386,24,-1256,-19,-820,108],[34,-1373,15,-1243,-29,-804,123],[53,-1386,35,-1256,-21,-802,96],[70,-1373,56,-1243,-13,-824,116],[98,-1373,89,-1243,8,-798,145],[142,-1360,134,-1230,53,-813,13],[172,-1348,162,-1218,73,-802,127],[185,-1360,171,-1230,100,-824,46],[178,-1361,161,-1231,109,-818,120],[99,-1399,88,-1269,9,-843,252],[68,-1414,56,-1284,22,-890,-79]],[[-1,-1410,7,-1280,-14,-840,-1],[17,-1410,20,-1280,-19,-834,61],[1,-1410,8,-1280,-19,-831,17],[-16,-1386,-5,-1256,-24,-822,-4],[-7,-1397,1,-1267,-17,-821,-28],[-16,-1373,-8,-1243,-22,-798,-8],[-26,-1373,-18,-1243,-32,-805,-31],[-16,-1359,-15,-1229,-47,-792,59],[-29,-1347,-29,-1217,-49,-777,45],[-24,-1346,-28,-1216,-75,-776,142],[-37,-1347,-37,-1217,-58,-772,80],[-31,-1348,-29,-1218,-54,-778,-6],[-28,-1359,-20,-1229,-48,-777,4],[-28,-1374,-15,-1244,-37,-824,60]],[[-47,-1427,-29,-1297,-13,-827,20],[-34,-1404,-16,-1274,-23,-800,84],[-12,-1415,5,-1285,4,-802,-23],[4,-1394,22,-1264,17,-788,-31],[4,-1405,23,-1275,20,-808,-62],[-23,-1394,-7,-1264,-10,-787,-19],[-62,-1393,-48,-1263,-28,-776,10],[-110,-1382,-102,-1252,-69,-781,69],[-165,-1360,-161,-1230,-91,-779,65],[-190,-1360,-189,-1230,-109,-778,-10],[-163,-1338,-167,-1208,-94,-761,41],[-170,-1360,-163,-1230,-97,-781,22],[-86,-1382,-75,-1252,-44,-794,25],[-34,-1383,-21,-1253,-5,-801,68]],[[-104,-1441,-76,-1311,-5,-865,-137],[-100,-1428,-68,-1298,-17,-851,-75],[-59,-1428,-31,-1298,-33,-851,23],[-53,-1417,-20,-1287,-18,-832,-15],[-38,-1406,-7,-1276,-6,-829,52],[-68,-1394,-40,-1264,-20,-827,61],[-100,-1395,-79,-1265,-41,-832,14],[-214,-1418,-185,-1288,-93,-859,-210],[-264,-1428,-243,-1298,-101,-856,-67],[-306,-1428,-286,-1298,-155,-859,-175],[-310,-1428,-287,-1298,-144,-864,-137],[-260,-1428,-240,-1298,-104,-855,-36],[-185,-1450,-156,-1320,-57,-872,-250],[-140,-1451,-105,-1321,-33,-867,-261]],[[-102,-1466,-81,-1336,-13,-864,7],[-76,-1467,-57,-1337,1,-871,-46],[-83,-1477,-57,-1347,-5,-878,-42],[-87,-1465,-56,-1335,10,-868,-53],[-79,-1465,-49,-1335,8,-864,-56],[-97,-1477,-68,-1347,-7,-883,-47],[-127,-1465,-99,-1335,-33,-864,-32],[-183,-1453,-153,-1323,-81,-863,-21],[-224,-1455,-195,-1325,-88,-871,-3],[-216,-1455,-195,-1325,-109,-873,-5],[-217,-1466,-195,-1336,-91,-886,-1],[-202,-1455,-179,-1325,-95,-877,-62],[-165,-1465,-137,-1335,-67,-888,22],[-133,-1466,-104,-1336,-40,-884,16]]],"Plate72/m-sweep":[[[-31,-1552,-31,-1412,-13,-919,-33],[-33,-1539,-32,-1399,-7,-910,6],[-28,-1526,-29,-1386,-12,-891,-7],[-28,-1513,-29,-1373,-15,-881,-34],[-27,-1489,-27,-1349,-23,-881,14],[-5,-1487,-8,-1347,-1,-873,-12],[6,-1500,3,-1360,6,-879,-1],[2,-1527,5,-1387,17,-883,-18],[17,-1539,21,-1399,34,-884,-35],[24,-1539,28,-1399,75,-891,-126],[28,-1539,30,-1399,82,-892,-112],[9,-1539,13,-1399,48,-895,-129],[-20,-1552,-16,-1412,14,-905,-38],[-35,-1552,-33,-1412,-2,-914,-36]],[[64,-1546,41,-1406,-11,-931,21],[60,-1546,34,-1406,-8,-930,30],[48,-1508,20,-1368,-25,-903,41],[33,-1507,5,-1367,-45,-895,47],[40,-1494,9,-1354,-25,-880,118],[22,-1482,7,-1342,-45,-885,59],[92,-1482,73,-1342,6,-880,48],[185,-1494,165,-1354,113,-862,-32],[250,-1494,235,-1354,163,-862,-30],[288,-1507,275,-1367,167,-865,36],[306,-1507,286,-1367,203,-869,-11],[254,-1507,236,-1367,161,-870,-8],[163,-1507,137,-1367,95,-878,-16],[70,-1533,48,-1393,18,-911,-20]],[[107,-1499,79,-1359,5,-905,44],[104,-1505,71,-1365,8,-903,75],[59,-1469,29,-1329,67,-849,67],[53,-1465,19,-1325,44,-831,2],[46,-1458,12,-1318,47,-816,-26],[77,-1447,49,-1307,71,-816,-48],[131,-1441,106,-1301,83,-822,56],[268,-1430,235,-1290,134,-831,98],[323,-1420,302,-1280,147,-824,134],[363,-1420,345,-1280,208,-820,159],[354,-1429,336,-1289,186,-825,214],[343,-1438,315,-1298,182,-824,152],[208,-1483,179,-1343,62,-869,145],[114,-1508,86,-1368,18,-902,22]],[[114,-1496,90,-1356,66,-899,50],[97,-1510,73,-1370,37,-908,56],[109,-1483,77,-1343,62,-881,46],[67,-1470,41,-1330,25,-863,35],[50,-1457,27,-1317,21,-846,38],[74,-1432,52,-1292,34,-834,19],[84,-1420,70,-1280,29,-834,66],[143,-1432,130,-1292,64,-821,54],[203,-1406,189,-1266,101,-804,127],[253,-1407,234,-1267,137,-815,36],[243,-1394,225,-1254,116,-806,54],[236,-1406,213,-1266,111,-810,70],[166,-1446,142,-1306,76,-851,136],[124,-1495,98,-1355,61,-894,109]],[[17,-1475,21,-1335,-8,-875,53],[8,-1488,14,-1348,-19,-888,27],[13,-1487,17,-1347,-5,-894,-15],[13,-1487,17,-1347,-4,-890,-35],[5,-1475,11,-1335,-26,-867,11],[-17,-1462,-8,-1322,-32,-867,-28],[-13,-1449,-8,-1309,-31,-848,20],[-43,-1397,-35,-1257,-53,-800,4],[-41,-1372,-39,-1232,-59,-783,5],[-48,-1359,-46,-1219,-40,-759,7],[-52,-1360,-48,-1220,-73,-770,49],[-38,-1385,-35,-1245,-92,-783,250],[-38,-1449,-27,-1309,-36,-831,-133],[-6,-1488,2,-1348,-37,-876,23]],[[-49,-1501,-30,-1361,-39,-870,132],[-22,-1502,-6,-1362,-33,-869,181],[12,-1502,24,-1362,-36,-876,162],[-2,-1459,19,-1319,0,-871,-51],[11,-1469,29,-1329,12,-863,-61],[-27,-1458,-10,-1318,-16,-854,-59],[-66,-1425,-54,-1285,-63,-820,90],[-150,-1413,-139,-1273,-98,-813,54],[-246,-1402,-232,-1262,-163,-798,39],[-283,-1402,-270,-1262,-188,-795,-4],[-246,-1393,-241,-1253,-175,-797,6],[-220,-1413,-210,-1273,-130,-813,19],[-119,-1436,-104,-1296,-68,-838,126],[-42,-1492,-27,-1352,-33,-872,90]],[[-110,-1514,-81,-1374,-43,-897,-154],[-79,-1525,-52,-1385,-13,-902,-112],[-44,-1503,-18,-1363,18,-884,-28],[-25,-1492,2,-1352,56,-874,-33],[-32,-1470,-2,-1330,38,-869,-48],[-90,-1480,-58,-1340,-15,-870,-68],[-136,-1491,-110,-1351,-38,-881,-66],[-253,-1492,-225,-1352,-113,-883,-210],[-304,-1481,-288,-1341,-164,-866,-148],[-341,-1469,-329,-1329,-189,-852,-129],[-389,-1469,-362,-1329,-240,-857,-114],[-302,-1480,-284,-1340,-185,-874,-88],[-156,-1492,-139,-1352,-88,-895,-62],[-91,-1526,-69,-1386,9,-916,-102]],[[-140,-1539,-110,-1399,-12,-927,-17],[-105,-1540,-79,-1400,2,-940,-116],[-82,-1527,-56,-1387,22,-935,-66],[-76,-1527,-47,-1387,8,-909,-24],[-51,-1504,-27,-1364,22,-890,-21],[-95,-1494,-68,-1354,-13,-888,-32],[-87,-1516,-72,-1376,8,-910,-45],[-203,-1516,-174,-1376,-64,-920,-145],[-241,-1505,-217,-1365,-81,-921,-153],[-284,-1516,-257,-1376,-118,-921,-119],[-282,-1516,-255,-1376,-100,-928,-101],[-238,-1516,-215,-1376,-68,-914,-107],[-186,-1516,-157,-1376,-54,-947,-34],[-124,-1527,-98,-1387,3,-954,-78]]],"Plate72/w-sweep":[[[-23,-1489,-25,-1359,-19,-913,12],[-17,-1476,-20,-1346,2,-897,-21],[-41,-1464,-38,-1334,-19,-883,26],[-13,-1475,-17,-1345,-19,-880,20],[-8,-1450,-12,-1320,-5,-851,6],[10,-1450,3,-1320,3,-856,25],[-3,-1463,-4,-1333,12,-859,-15],[-4,-1437,0,-1307,31,-849,-46],[14,-1463,18,-1333,41,-867,-38],[22,-1451,26,-1321,52,-860,-23],[20,-1439,24,-1309,46,-857,-45],[27,-1451,26,-1321,64,-863,-31],[3,-1463,0,-1333,29,-882,-31],[-14,-1450,-17,-1320,19,-883,-7]],[[67,-1479,43,-1349,11,-895,40],[64,-1465,38,-1335,5,-868,34],[44,-1452,18,-1322,11,-865,20],[35,-1415,7,-1285,5,-842,26],[21,-1427,-4,-1297,-1,-844,61],[61,-1426,37,-1296,25,-849,14],[99,-1428,78,-1298,41,-847,73],[187,-1415,165,-1285,96,-818,71],[243,-1401,227,-1271,141,-813,39],[302,-1401,281,-1271,192,-817,47],[282,-1403,264,-1273,173,-829,103],[239,-1414,222,-1284,159,-840,83],[155,-1426,130,-1296,77,-837,104],[83,-1429,58,-1299,35,-848,87]],[[94,-1412,69,-1282,53,-841,-123,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[66,-1394,43,-1264,48,-847,-178,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[20,-1382,1,-1252,32,-827,-36,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[40,-1379,10,-1249,31,-803,-89,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[35,-1366,5,-1236,37,-774,-82,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[83,-1336,54,-1206,79,-783,-48,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[153,-1318,123,-1188,88,-779,-20,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[192,-1324,177,-1194,108,-782,33,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[288,-1336,272,-1206,187,-764,24,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[330,-1336,316,-1206,181,-767,46,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[319,-1342,305,-1212,168,-781,103,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[324,-1336,297,-1206,164,-779,116,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[146,-1366,131,-1236,83,-827,28,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]],[101,-1366,76,-1236,51,-846,-96,[],[-361,-54,96,-90,205,54,151,181,24,187,-96,271,-151,391,-187,488,-355,512,-391,452]]],[[88,-1418,70,-1288,16,-866,141],[80,-1406,60,-1276,2,-851,171],[52,-1404,34,-1274,-31,-837,122],[41,-1392,22,-1262,-11,-805,125],[28,-1391,11,-1261,-14,-803,132],[56,-1379,39,-1249,-9,-782,109],[90,-1379,74,-1249,12,-786,170],[128,-1328,117,-1198,38,-781,149],[169,-1315,161,-1185,74,-768,236],[213,-1303,201,-1173,97,-759,109],[213,-1303,200,-1173,92,-765,215],[188,-1328,175,-1198,93,-791,34],[95,-1355,87,-1225,32,-828,83],[67,-1405,55,-1275,-5,-864,144]],[[22,-1398,24,-1268,14,-842,-28],[10,-1398,15,-1268,8,-831,-35],[22,-1397,23,-1267,6,-840,20],[25,-1363,26,-1233,2,-816,-13],[14,-1374,17,-1244,-12,-829,23],[1,-1374,5,-1244,-19,-815,40],[-4,-1374,-2,-1244,-23,-814,23],[-20,-1352,-18,-1222,-27,-784,-20],[-24,-1329,-25,-1199,-57,-765,37],[-42,-1318,-41,-1188,-72,-778,3],[-48,-1317,-45,-1187,-78,-747,56],[-37,-1340,-34,-1210,-70,-779,112],[-1,-1374,1,-1244,-24,-798,-142],[13,-1409,16,-1279,-17,-836,41]],[[-19,-1418,-8,-1288,-8,-825,86],[-17,-1419,-3,-1289,-4,-820,83],[12,-1417,24,-1287,0,-817,50],[12,-1395,28,-1265,-1,-799,-50],[26,-1386,39,-1256,28,-816,-4],[-5,-1384,6,-1254,-10,-793,-98],[-47,-1361,-39,-1231,-34,-805,-4],[-138,-1340,-128,-1210,-113,-769,103],[-231,-1329,-218,-1199,-144,-762,-34],[-244,-1339,-238,-1209,-160,-762,-4],[-231,-1330,-226,-1200,-155,-761,-28],[-180,-1341,-177,-1211,-128,-779,12],[-83,-1373,-76,-1243,-35,-812,-8],[-10,-1395,-3,-1265,18,-837,18]],[[-87,-1449,-64,-1319,7,-866,-158],[-84,-1427,-56,-1297,-11,-850,-121],[-54,-1416,-26,-1286,-21,-841,-12],[-35,-1415,-6,-1285,4,-833,3],[-44,-1393,-12,-1263,-6,-826,-61],[-50,-1392,-29,-1262,-19,-825,-35],[-139,-1382,-112,-1252,-82,-826,-59],[-231,-1415,-206,-1285,-119,-846,-135],[-306,-1403,-285,-1273,-148,-833,-181],[-351,-1404,-331,-1274,-207,-836,-69],[-342,-1403,-322,-1273,-195,-829,-63],[-274,-1403,-260,-1273,-144,-849,-40],[-178,-1437,-155,-1307,-64,-875,-67],[-106,-1449,-80,-1319,-11,-855,-64]],[[-105,-1466,-83,-1336,-27,-876,-22],[-82,-1455,-62,-1325,-15,-866,-55],[-82,-1444,-57,-1314,-6,-866,-38],[-64,-1443,-39,-1313,24,-854,-5],[-65,-1442,-38,-1312,17,-851,-42],[-92,-1442,-65,-1312,16,-859,-44],[-104,-1442,-85,-1312,-4,-847,-61],[-194,-1442,-167,-1312,-93,-853,-141],[-232,-1443,-208,-1313,-126,-853,-101],[-241,-1443,-222,-1313,-126,-857,-77],[-255,-1443,-231,-1313,-132,-859,-106],[-215,-1443,-195,-1313,-95,-861,-58],[-176,-1443,-148,-1313,-82,-857,-89],[-128,-1443,-101,-1313,-44,-869,-20]]],"Plate72/m-backhand":[[[19,-1567,14,-1427,20,-919,-1],[-25,-1555,-20,-1415,-18,-915,-28],[-19,-1542,-18,-1402,-26,-901,-14],[-11,-1517,-14,-1377,-5,-888,-59],[-19,-1504,-22,-1364,-4,-874,-16],[-15,-1504,-17,-1364,-9,-876,-47],[-11,-1529,-9,-1389,-8,-883,19],[15,-1529,16,-1389,8,-884,30],[36,-1516,37,-1376,24,-882,12],[36,-1516,40,-1376,39,-882,-36],[45,-1517,46,-1377,42,-883,-10],[28,-1506,31,-1366,10,-891,-5],[32,-1530,29,-1390,32,-906,18],[-2,-1531,0,-1391,-10,-910,-6]],[[127,-1556,92,-1416,19,-926,28],[95,-1543,64,-1403,10,-913,-12],[78,-1531,43,-1391,-15,-904,39],[39,-1518,8,-1378,-46,-888,-5],[35,-1517,1,-1377,-37,-897,-16],[69,-1506,35,-1366,-21,-888,33],[110,-1506,83,-1366,7,-889,38],[219,-1518,186,-1378,97,-902,40],[297,-1504,264,-1364,148,-881,101],[331,-1505,300,-1365,174,-888,-19],[289,-1493,267,-1353,151,-888,75],[274,-1492,248,-1352,144,-893,13],[191,-1531,160,-1391,69,-921,42],[139,-1544,105,-1404,36,-938,34]],[[55,-1481,36,-1341,41,-886,-109],[80,-1474,51,-1334,26,-872,-106],[64,-1483,31,-1343,-13,-853,107],[40,-1468,6,-1328,-25,-835,120],[45,-1458,7,-1318,-15,-824,153],[87,-1445,47,-1305,12,-832,44],[140,-1455,106,-1315,36,-829,127],[199,-1422,175,-1282,77,-806,52],[266,-1420,248,-1280,135,-805,61],[293,-1423,279,-1283,143,-810,84],[321,-1411,300,-1271,189,-806,72],[311,-1419,283,-1279,206,-819,93],[161,-1471,140,-1331,84,-867,34],[129,-1474,97,-1334,61,-892,-49]],[[100,-1478,72,-1338,70,-878,1],[23,-1477,12,-1337,-11,-872,20],[67,-1477,41,-1337,20,-858,194],[10,-1465,-5,-1325,-26,-855,120],[6,-1451,-10,-1311,-24,-844,101],[60,-1451,36,-1311,24,-837,89],[77,-1439,59,-1299,32,-834,56],[136,-1425,117,-1285,86,-829,36],[147,-1400,138,-1260,68,-818,60],[179,-1412,168,-1272,73,-812,108],[154,-1400,148,-1260,51,-804,45],[195,-1401,174,-1261,113,-804,67],[69,-1438,63,-1298,31,-814,-6],[41,-1477,30,-1337,11,-866,-39]],[[-5,-1494,-3,-1354,-2,-873,40],[-2,-1482,0,-1342,-7,-881,116],[22,-1481,21,-1341,48,-862,-89],[8,-1481,12,-1341,40,-860,-19],[14,-1469,18,-1329,28,-841,56],[14,-1456,16,-1316,28,-839,74],[18,-1455,14,-1315,9,-845,59],[-26,-1431,-24,-1291,-31,-817,59],[-45,-1405,-43,-1265,-56,-795,57],[-65,-1405,-61,-1265,-69,-815,-22],[-55,-1393,-53,-1253,-60,-808,-43],[-87,-1393,-76,-1253,-76,-805,-42],[-47,-1456,-40,-1316,-48,-841,14],[-51,-1482,-39,-1342,-49,-875,29]],[[-48,-1540,-33,-1400,-11,-882,1],[-44,-1529,-26,-1389,16,-883,-29],[-6,-1518,10,-1378,34,-874,-10],[9,-1518,28,-1378,50,-865,-19],[2,-1507,26,-1367,65,-849,-73],[-2,-1486,15,-1346,42,-823,-75],[-56,-1443,-42,-1303,4,-822,25],[-118,-1420,-110,-1280,-55,-817,-70],[-194,-1398,-187,-1258,-108,-805,-13],[-249,-1409,-238,-1269,-162,-800,134],[-228,-1409,-221,-1269,-160,-811,-85],[-225,-1400,-211,-1260,-149,-805,-46],[-115,-1442,-103,-1302,-87,-824,118],[-47,-1508,-36,-1368,-26,-864,189]],[[-86,-1539,-59,-1399,-16,-905,-143],[-71,-1539,-45,-1399,-9,-891,-99],[-54,-1507,-24,-1367,-26,-876,29],[-13,-1497,15,-1357,29,-857,24],[-9,-1485,21,-1345,35,-845,36],[-22,-1485,2,-1345,21,-845,-1],[-112,-1485,-85,-1345,-52,-855,-36],[-187,-1475,-167,-1335,-92,-865,-25],[-292,-1463,-267,-1323,-130,-863,-156],[-331,-1463,-308,-1323,-158,-869,-178],[-325,-1474,-302,-1334,-160,-880,-128],[-285,-1463,-263,-1323,-144,-876,-68],[-144,-1485,-127,-1345,-52,-899,-183],[-103,-1507,-77,-1367,-7,-925,-179]],[[-87,-1515,-61,-1375,3,-911,-112],[-82,-1525,-57,-1385,-1,-913,-105],[-62,-1515,-37,-1375,5,-895,-97],[-62,-1502,-34,-1362,5,-885,-108],[-40,-1502,-16,-1362,20,-876,-113],[-45,-1502,-25,-1362,12,-880,-76],[-64,-1502,-49,-1362,37,-893,-123],[-145,-1492,-124,-1352,-43,-875,-174],[-199,-1492,-176,-1352,-68,-879,-125],[-225,-1492,-202,-1352,-100,-882,-83],[-204,-1502,-186,-1362,-112,-885,-61],[-183,-1502,-165,-1362,-88,-887,-61],[-139,-1514,-115,-1374,-27,-914,-165],[-131,-1514,-98,-1374,-38,-922,-121]]],"Plate72/w-backhand":[[[-5,-1496,-4,-1366,1,-925,-43],[-13,-1484,-11,-1354,-13,-898,-33],[-20,-1471,-19,-1341,-37,-885,-9],[-18,-1458,-19,-1328,-31,-873,-36],[-22,-1458,-23,-1328,-35,-875,-55],[-20,-1458,-20,-1328,-25,-874,-40],[-13,-1458,-10,-1328,-7,-879,-50],[23,-1457,22,-1327,4,-875,-12],[38,-1420,38,-1290,23,-859,-21],[42,-1421,44,-1291,11,-857,-6],[38,-1420,40,-1290,22,-855,-40],[22,-1419,26,-1289,16,-859,-51],[2,-1421,6,-1291,2,-865,-34],[-11,-1445,-7,-1315,-4,-879,-47]],[[101,-1466,72,-1336,26,-914,79],[114,-1465,79,-1335,22,-907,82],[86,-1465,50,-1335,10,-906,69],[92,-1453,49,-1323,20,-901,-20],[47,-1452,12,-1322,-6,-905,-94],[75,-1452,41,-1322,2,-903,-51],[97,-1465,73,-1335,22,-906,-56],[157,-1415,138,-1285,57,-864,127],[242,-1402,220,-1272,109,-854,173],[267,-1391,248,-1261,136,-851,189],[272,-1389,251,-1259,134,-837,168],[235,-1403,216,-1273,120,-848,114],[192,-1415,160,-1285,86,-862,131],[137,-1441,103,-1311,41,-886,129]],[[55,-1422,36,-1292,41,-855,-65,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[39,-1416,21,-1286,50,-842,-118,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[20,-1394,-1,-1264,16,-822,-44,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[21,-1389,-7,-1259,10,-810,16,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[34,-1394,0,-1264,23,-823,57,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[62,-1397,29,-1267,42,-823,0,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[106,-1345,81,-1215,82,-802,15,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[160,-1328,144,-1198,73,-786,12,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[226,-1364,215,-1234,130,-792,176,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[277,-1361,264,-1231,175,-794,131,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[225,-1350,224,-1220,150,-783,101,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[251,-1367,235,-1237,144,-789,74,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[124,-1425,111,-1295,59,-868,11,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]],[111,-1422,84,-1292,92,-875,4,[],[-331,-50,88,-83,188,50,138,166,22,171,-88,248,-138,359,-171,447,-326,469,-359,414]]],[[24,-1394,15,-1264,-10,-832,134],[30,-1394,18,-1264,4,-841,183],[20,-1395,6,-1265,-10,-846,22],[34,-1394,14,-1264,13,-833,136],[3,-1382,-11,-1252,9,-826,99],[28,-1382,12,-1252,19,-828,123],[41,-1380,32,-1250,17,-822,-32],[95,-1356,85,-1226,28,-783,157],[142,-1331,132,-1201,63,-741,179],[151,-1330,145,-1200,66,-734,135],[155,-1306,147,-1176,68,-731,126],[140,-1318,131,-1188,65,-736,25],[99,-1368,84,-1238,38,-804,35],[61,-1418,46,-1288,9,-838,-61]],[[-8,-1417,-6,-1287,-9,-838,-12],[-8,-1429,-5,-1299,-31,-857,116],[-4,-1427,0,-1297,20,-846,-50],[14,-1438,16,-1308,4,-850,49],[14,-1418,17,-1288,19,-851,128],[10,-1394,12,-1264,6,-806,14],[-7,-1384,-4,-1254,-8,-798,7],[-28,-1350,-26,-1220,-22,-763,-36],[-47,-1307,-45,-1177,-43,-743,-18],[-44,-1284,-44,-1154,-51,-730,-2],[-36,-1296,-39,-1166,-24,-741,-34],[-40,-1307,-40,-1177,-23,-746,-39],[-21,-1350,-20,-1220,-16,-784,-7],[-6,-1385,-6,-1255,-1,-800,-114]],[[-54,-1435,-37,-1305,-16,-833,28],[-35,-1434,-20,-1304,12,-831,-47],[-15,-1424,3,-1294,23,-817,-27],[24,-1435,38,-1305,42,-819,-67],[38,-1423,51,-1293,51,-803,-161],[22,-1423,32,-1293,33,-807,-106],[-24,-1378,-19,-1248,16,-785,-25],[-155,-1367,-137,-1237,-80,-782,-77],[-189,-1344,-180,-1214,-97,-774,-50],[-236,-1333,-225,-1203,-157,-762,59],[-237,-1333,-225,-1203,-169,-753,101],[-187,-1344,-180,-1214,-138,-739,-63],[-112,-1389,-100,-1259,-66,-802,87],[-52,-1423,-40,-1293,-10,-834,-11]],[[-85,-1442,-59,-1312,-19,-880,-136],[-78,-1441,-50,-1311,-5,-866,-78],[-55,-1430,-25,-1300,-6,-841,14],[-10,-1418,15,-1288,26,-821,4],[14,-1418,37,-1288,54,-824,-68],[-6,-1406,13,-1276,38,-821,12],[-82,-1396,-62,-1266,-17,-812,-47],[-189,-1407,-166,-1277,-84,-838,-33],[-268,-1407,-246,-1277,-184,-835,-101],[-302,-1396,-283,-1266,-223,-852,80],[-304,-1406,-283,-1276,-231,-858,62],[-268,-1418,-248,-1288,-211,-861,121],[-151,-1430,-132,-1300,-92,-877,-35],[-91,-1452,-68,-1322,3,-867,-197]],[[-96,-1460,-69,-1330,-56,-890,120],[-72,-1462,-49,-1332,-26,-894,110],[-54,-1450,-32,-1320,-49,-889,128],[-24,-1449,-6,-1319,1,-860,-60],[-28,-1427,-8,-1297,13,-840,-146],[-32,-1437,-15,-1307,-5,-845,-108],[-61,-1427,-47,-1297,-67,-882,136],[-106,-1427,-94,-1297,-44,-860,-9],[-161,-1416,-147,-1286,-75,-854,0],[-192,-1426,-176,-1296,-97,-861,-18],[-199,-1426,-180,-1296,-87,-861,-34],[-171,-1437,-154,-1307,-81,-863,-11],[-141,-1449,-115,-1319,-73,-864,-65],[-100,-1461,-75,-1331,-60,-891,21]]],"Plate72/m-thrust":[[[-52,-1574,-47,-1434,-41,-948,4],[-50,-1573,-45,-1433,-46,-942,15],[-46,-1535,-42,-1395,-39,-913,-58],[-75,-1522,-64,-1382,-52,-898,-60],[-54,-1509,-48,-1369,-49,-890,-37],[-56,-1509,-47,-1369,-40,-894,-69],[-26,-1534,-21,-1394,-12,-890,-62],[-18,-1534,-10,-1394,-13,-891,-45],[-2,-1535,6,-1395,8,-894,-2],[11,-1535,18,-1395,51,-889,-57],[8,-1535,16,-1395,45,-884,-4],[-7,-1535,1,-1395,32,-887,-66],[-26,-1536,-21,-1396,-23,-928,12],[-37,-1548,-35,-1408,-18,-933,14]],[[63,-1554,40,-1414,0,-945,11],[58,-1541,33,-1401,-14,-937,14],[34,-1514,10,-1374,-12,-920,15],[30,-1514,2,-1374,-34,-902,193],[43,-1501,12,-1361,-44,-901,242],[65,-1501,43,-1361,-26,-904,174],[143,-1488,121,-1348,62,-881,-31],[262,-1501,239,-1361,142,-864,-3],[360,-1490,341,-1350,210,-861,32],[404,-1488,388,-1348,241,-858,43],[397,-1488,380,-1348,232,-851,52],[354,-1501,332,-1361,204,-879,-26],[193,-1502,168,-1362,88,-908,15],[110,-1515,79,-1375,9,-938,-9]],[[67,-1466,48,-1326,23,-896,-80],[57,-1460,35,-1320,-7,-879,-80],[59,-1443,29,-1303,-51,-873,53],[25,-1431,-2,-1291,-21,-845,175],[6,-1439,-17,-1299,-30,-831,-27],[83,-1431,59,-1291,15,-815,37],[184,-1428,159,-1288,7,-837,83],[340,-1382,312,-1242,163,-798,58],[399,-1396,391,-1256,191,-801,102],[465,-1390,459,-1250,229,-799,121],[448,-1390,443,-1250,244,-808,67],[428,-1403,408,-1263,230,-820,80],[169,-1484,161,-1344,65,-872,5],[63,-1502,49,-1362,4,-904,5]],[[97,-1512,77,-1372,53,-926,38],[52,-1485,39,-1345,11,-883,55],[26,-1461,15,-1321,-13,-867,40],[59,-1459,34,-1319,10,-869,85],[65,-1459,38,-1319,12,-864,84],[82,-1446,62,-1306,3,-864,126],[112,-1421,100,-1281,43,-816,-45],[220,-1384,203,-1244,112,-797,128],[278,-1344,268,-1204,135,-760,206],[323,-1344,313,-1204,161,-780,58],[321,-1332,309,-1192,166,-763,70],[274,-1344,263,-1204,125,-761,281],[161,-1421,146,-1281,87,-834,31],[112,-1472,90,-1332,62,-892,-58]],[[25,-1482,27,-1342,-12,-888,59],[21,-1470,23,-1330,-21,-890,74],[14,-1469,18,-1329,-19,-885,88],[-5,-1469,4,-1329,-31,-887,48],[2,-1443,8,-1303,-8,-855,-47],[-3,-1455,2,-1315,-17,-856,-16],[8,-1430,7,-1290,-34,-845,53],[-48,-1365,-39,-1225,-67,-811,142],[-57,-1326,-51,-1186,-71,-759,5],[-61,-1300,-56,-1160,-65,-716,1],[-53,-1287,-49,-1147,-69,-720,-26],[-48,-1313,-43,-1173,-43,-757,-54],[-9,-1417,-5,-1277,-33,-858,101],[17,-1469,19,-1329,-22,-892,74]],[[-51,-1512,-31,-1372,-25,-907,142],[-44,-1491,-22,-1351,-30,-893,153],[-21,-1491,0,-1351,-27,-878,104],[-25,-1479,2,-1339,-27,-881,15],[-8,-1479,15,-1339,-11,-865,17],[-48,-1436,-30,-1296,-29,-828,-20],[-99,-1435,-88,-1295,-81,-839,23],[-239,-1370,-222,-1230,-183,-785,139],[-334,-1347,-321,-1207,-221,-771,108],[-382,-1337,-371,-1197,-257,-765,-11],[-386,-1336,-372,-1196,-277,-760,-10],[-318,-1358,-305,-1218,-229,-777,59],[-167,-1425,-148,-1285,-110,-842,140],[-56,-1491,-39,-1351,-34,-884,155]],[[-111,-1520,-81,-1380,-30,-914,-193],[-107,-1510,-73,-1370,-23,-888,-187],[-44,-1488,-18,-1348,18,-883,-58],[-53,-1488,-19,-1348,-7,-883,-43],[-41,-1466,-9,-1326,13,-866,-45],[-100,-1487,-72,-1347,-32,-878,-24],[-167,-1464,-146,-1324,-63,-868,-206],[-344,-1443,-316,-1303,-177,-849,-256],[-463,-1431,-439,-1291,-258,-825,-209],[-511,-1432,-494,-1292,-278,-824,-239],[-523,-1422,-499,-1282,-292,-842,-267],[-445,-1454,-421,-1314,-233,-865,-173],[-245,-1499,-218,-1359,-112,-895,-131],[-137,-1531,-104,-1391,-36,-922,-140]],[[-136,-1535,-107,-1395,-26,-930,-20],[-153,-1524,-115,-1384,-42,-925,-78],[-95,-1523,-66,-1383,7,-918,-92],[-78,-1512,-49,-1372,4,-901,-76],[-76,-1501,-47,-1361,13,-896,-50],[-121,-1490,-92,-1350,-20,-891,-35],[-127,-1501,-111,-1361,1,-895,-115],[-260,-1501,-233,-1361,-68,-890,-84],[-325,-1491,-303,-1351,-103,-892,-130],[-366,-1490,-345,-1350,-162,-882,-132],[-381,-1501,-354,-1361,-159,-875,-184],[-327,-1501,-303,-1361,-127,-902,-155],[-196,-1512,-173,-1372,-60,-925,-73],[-136,-1513,-108,-1373,-23,-933,-81]]],"Plate72/w-thrust":[[[-34,-1472,-33,-1342,-24,-909,11],[-38,-1471,-36,-1341,-27,-894,13],[-45,-1470,-40,-1340,-25,-889,-9],[-46,-1458,-42,-1328,-26,-877,0],[-38,-1433,-35,-1303,-29,-864,-7],[-44,-1445,-37,-1315,-25,-867,15],[-36,-1446,-28,-1316,-15,-874,49],[-8,-1434,-3,-1304,12,-883,1],[17,-1434,20,-1304,32,-863,-1],[30,-1434,32,-1304,31,-871,20],[9,-1422,16,-1292,44,-865,-78],[12,-1437,15,-1307,37,-876,-5],[-15,-1437,-13,-1307,15,-885,-39],[-35,-1455,-32,-1325,-19,-904,39]],[[67,-1469,43,-1339,-6,-892,48],[53,-1430,30,-1300,-21,-855,46],[31,-1418,9,-1288,-35,-845,-64],[9,-1404,-12,-1274,-23,-826,77],[-1,-1404,-20,-1274,3,-843,25],[38,-1403,24,-1273,1,-820,41],[114,-1391,99,-1261,57,-829,-17],[265,-1442,239,-1312,130,-837,82],[348,-1444,327,-1314,197,-837,87],[385,-1418,369,-1288,223,-818,122],[348,-1430,338,-1300,185,-831,103],[341,-1432,318,-1302,182,-847,97],[205,-1482,176,-1352,101,-888,112],[83,-1456,59,-1326,12,-882,62]],[[67,-1457,49,-1327,32,-855,-68,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[52,-1425,32,-1295,24,-843,53,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[46,-1402,20,-1272,34,-808,8,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[17,-1383,-7,-1253,-2,-802,39,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[24,-1379,-2,-1249,3,-782,8,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[69,-1348,49,-1218,41,-775,16,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[180,-1320,155,-1190,31,-801,-159,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[277,-1322,262,-1192,166,-778,-41,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[399,-1305,386,-1175,236,-761,81,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[428,-1311,424,-1181,243,-753,82,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[458,-1300,443,-1170,269,-757,104,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[405,-1314,386,-1184,229,-770,92,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[152,-1414,146,-1284,49,-847,75,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]],[106,-1428,81,-1298,49,-859,12,[],[-342,-51,91,-86,194,51,143,171,23,177,-91,257,-143,371,-177,462,-337,485,-371,428]]],[[44,-1390,37,-1260,-14,-832,166],[25,-1403,19,-1273,-47,-855,53],[10,-1377,3,-1247,-69,-828,108],[31,-1364,14,-1234,-24,-806,136],[15,-1340,1,-1210,-52,-777,157],[46,-1365,36,-1235,-32,-789,70],[94,-1352,85,-1222,1,-786,13],[191,-1303,179,-1173,58,-772,119],[225,-1265,224,-1135,81,-717,256],[297,-1253,289,-1123,136,-729,-50],[271,-1240,267,-1110,128,-717,59],[266,-1265,253,-1135,126,-728,184],[148,-1328,135,-1198,51,-794,5],[65,-1378,54,-1248,2,-841,6]],[[2,-1396,9,-1266,-17,-819,2],[-7,-1409,2,-1279,-15,-829,31],[0,-1395,7,-1265,-7,-818,27],[-3,-1395,5,-1265,-6,-812,73],[-1,-1358,6,-1228,0,-789,-6],[10,-1344,12,-1214,-7,-757,7],[-2,-1356,0,-1226,-23,-772,59],[-32,-1295,-27,-1165,-46,-720,43],[-45,-1269,-41,-1139,-71,-719,102],[-39,-1255,-38,-1125,-73,-696,58],[-34,-1255,-35,-1125,-80,-704,78],[-47,-1256,-41,-1126,-72,-714,78],[-20,-1331,-13,-1201,-42,-753,63],[-6,-1357,2,-1227,-29,-784,43]],[[-17,-1418,-6,-1288,2,-813,22],[-11,-1418,1,-1288,-2,-817,-8],[2,-1407,16,-1277,3,-806,30],[23,-1385,36,-1255,11,-775,60],[15,-1385,30,-1255,9,-787,4],[-16,-1353,-7,-1223,-8,-771,55],[-99,-1352,-87,-1222,-59,-763,-20],[-205,-1296,-194,-1166,-132,-714,0],[-283,-1274,-279,-1144,-185,-694,-25],[-359,-1251,-349,-1121,-230,-666,-42],[-344,-1241,-335,-1111,-239,-657,-29],[-261,-1285,-258,-1155,-176,-699,-21],[-139,-1353,-126,-1223,-82,-778,-10],[-44,-1419,-30,-1289,-4,-834,49]],[[-82,-1453,-60,-1323,16,-849,-211],[-82,-1442,-55,-1312,11,-854,-179],[-48,-1432,-22,-1302,6,-853,-171],[-28,-1409,-1,-1279,-14,-858,-3],[-31,-1408,-3,-1278,-39,-871,57],[-97,-1397,-70,-1267,-67,-841,-157],[-153,-1398,-134,-1268,-76,-839,-129],[-311,-1353,-287,-1223,-173,-801,-230],[-424,-1343,-405,-1213,-240,-787,-190],[-477,-1342,-461,-1212,-277,-780,-159],[-469,-1343,-452,-1213,-262,-790,-193],[-373,-1353,-362,-1223,-182,-782,-270],[-229,-1398,-204,-1268,-102,-833,-178],[-93,-1442,-72,-1312,-3,-846,-126]],[[-126,-1493,-98,-1363,-42,-891,9],[-88,-1458,-66,-1328,-25,-873,16],[-99,-1436,-70,-1306,-35,-860,-7],[-58,-1435,-34,-1305,21,-858,-10],[-54,-1423,-31,-1293,16,-839,-20],[-99,-1401,-76,-1271,-19,-828,-78],[-130,-1424,-112,-1294,-38,-844,-154],[-237,-1413,-213,-1283,-140,-834,-29],[-301,-1414,-281,-1284,-164,-846,3],[-361,-1413,-337,-1283,-198,-826,-63],[-349,-1403,-326,-1273,-181,-833,-71],[-302,-1414,-280,-1284,-155,-833,-65],[-173,-1424,-154,-1294,-64,-852,-61],[-137,-1435,-108,-1305,-62,-860,49]]],"Plate72/m-lunge":[[[2,-1602,2,-1462,-10,-941,-22],[-9,-1564,-8,-1424,-12,-933,-9],[-22,-1536,-21,-1396,-27,-909,-9],[-33,-1512,-31,-1372,-25,-890,-26],[-33,-1497,-32,-1357,-39,-874,-3],[-33,-1510,-30,-1370,-29,-883,-11],[-28,-1510,-22,-1370,-20,-885,-60],[17,-1510,18,-1370,11,-867,-13],[50,-1510,47,-1370,57,-868,-101],[59,-1497,56,-1357,73,-870,-10],[52,-1497,51,-1357,60,-881,23],[54,-1497,51,-1357,51,-877,4],[32,-1511,30,-1371,13,-899,9],[12,-1551,11,-1411,-9,-934,68]],[[103,-1563,73,-1423,5,-921,57],[98,-1538,66,-1398,15,-906,33],[87,-1535,50,-1395,-5,-907,34],[69,-1510,30,-1370,-24,-881,27],[54,-1522,16,-1382,-41,-893,24],[60,-1497,32,-1357,-28,-874,42],[122,-1496,102,-1356,35,-870,22],[294,-1470,264,-1330,168,-842,24],[351,-1457,335,-1317,231,-835,18],[429,-1443,409,-1303,284,-826,45],[440,-1444,415,-1304,290,-823,55],[388,-1446,360,-1306,250,-845,24],[266,-1497,237,-1357,162,-884,28],[164,-1497,131,-1357,74,-894,27]],[[44,-1516,28,-1376,15,-904,-46],[29,-1516,13,-1376,32,-905,-91],[37,-1500,11,-1360,4,-898,-73],[-2,-1479,-26,-1339,-78,-874,-3],[-23,-1454,-44,-1314,-119,-866,-78],[40,-1447,16,-1307,-33,-849,-140],[130,-1436,114,-1296,68,-843,-62],[306,-1384,286,-1244,173,-789,144],[464,-1360,439,-1220,297,-773,129],[514,-1340,495,-1200,333,-755,164],[516,-1338,495,-1198,320,-751,161],[450,-1360,426,-1220,277,-788,162],[255,-1418,238,-1278,144,-833,29],[141,-1484,116,-1344,62,-889,-20]],[[81,-1513,57,-1373,29,-923,110],[30,-1475,17,-1335,-22,-885,80],[17,-1461,3,-1321,-29,-866,59],[4,-1461,-10,-1321,-76,-840,71],[42,-1449,17,-1309,-12,-810,-111],[49,-1461,31,-1321,19,-816,-41],[107,-1434,93,-1294,80,-836,106],[255,-1396,227,-1256,147,-809,112],[313,-1345,292,-1205,195,-774,16],[314,-1318,304,-1178,207,-740,58],[316,-1306,304,-1166,213,-741,-8],[264,-1320,253,-1180,179,-755,41],[183,-1422,166,-1282,103,-836,138],[129,-1461,102,-1321,71,-875,119]],[[-6,-1515,-5,-1375,2,-917,1],[-9,-1502,-5,-1362,-16,-911,95],[-9,-1502,-2,-1362,-9,-898,54],[0,-1489,7,-1349,0,-877,42],[0,-1476,7,-1336,11,-866,25],[-4,-1476,2,-1336,4,-852,37],[-14,-1475,-10,-1335,-7,-862,1],[-33,-1310,-30,-1170,-48,-757,61],[-55,-1246,-51,-1106,-44,-697,14],[-56,-1232,-55,-1092,-24,-683,-42],[-71,-1246,-65,-1106,-32,-688,-90],[-69,-1283,-62,-1143,-37,-719,-64],[-55,-1336,-47,-1196,-50,-776,-24],[-45,-1425,-36,-1285,-26,-866,54]],[[-20,-1515,-11,-1375,6,-902,102],[-29,-1515,-14,-1375,-6,-890,27],[-3,-1504,13,-1364,20,-883,140],[-2,-1493,20,-1353,14,-866,74],[3,-1482,27,-1342,12,-858,127],[-10,-1460,6,-1320,26,-839,8],[-98,-1450,-85,-1310,-59,-824,89],[-259,-1382,-238,-1242,-188,-771,94],[-348,-1327,-333,-1187,-261,-748,107],[-396,-1294,-384,-1154,-294,-715,142],[-391,-1293,-378,-1153,-282,-714,168],[-326,-1328,-314,-1188,-244,-752,63],[-188,-1416,-178,-1276,-113,-830,9],[-97,-1504,-81,-1364,-44,-884,56]],[[-79,-1537,-54,-1397,-23,-895,-89],[-68,-1525,-42,-1385,11,-895,-136],[-51,-1514,-21,-1374,23,-879,-104],[-19,-1491,10,-1351,36,-868,-181],[-1,-1491,27,-1351,36,-869,-138],[-59,-1480,-30,-1340,-12,-863,-117],[-164,-1469,-139,-1329,-70,-847,-134],[-328,-1447,-302,-1307,-216,-834,-85],[-457,-1393,-434,-1253,-276,-798,-73],[-526,-1392,-504,-1252,-359,-781,-69],[-531,-1370,-506,-1230,-357,-785,-129],[-452,-1403,-427,-1263,-284,-811,-122],[-269,-1459,-248,-1319,-144,-853,-56],[-135,-1503,-111,-1363,-43,-893,-87]],[[-86,-1550,-61,-1410,-8,-926,-31],[-73,-1528,-50,-1388,11,-916,57],[-73,-1505,-46,-1365,6,-894,-54],[-52,-1505,-27,-1365,6,-894,1],[-48,-1494,-22,-1354,4,-885,6],[-77,-1493,-52,-1353,2,-875,-73],[-134,-1494,-112,-1354,-34,-874,-49],[-271,-1482,-239,-1342,-152,-876,-29],[-343,-1460,-315,-1320,-178,-875,-67],[-390,-1471,-361,-1331,-223,-877,-179],[-384,-1460,-356,-1320,-212,-869,-56],[-343,-1460,-312,-1320,-190,-867,-107],[-218,-1505,-193,-1365,-100,-919,-35],[-182,-1539,-142,-1399,-92,-933,-56]]],"Plate72/w-lunge":[[[-4,-1482,-3,-1352,-40,-924,19],[-23,-1521,-19,-1391,-42,-940,2],[-41,-1495,-34,-1365,-43,-922,2],[-36,-1508,-33,-1378,-57,-924,29],[-40,-1470,-37,-1340,-45,-894,-1],[-34,-1469,-30,-1339,-45,-894,13],[-32,-1469,-24,-1339,-50,-890,45],[14,-1430,15,-1300,13,-874,61],[39,-1429,39,-1299,-12,-876,42],[64,-1417,60,-1287,-4,-864,38],[48,-1417,48,-1287,-22,-880,52],[51,-1418,48,-1288,-27,-878,25],[52,-1430,44,-1300,19,-888,2],[42,-1456,33,-1326,20,-899,39]],[[105,-1481,75,-1351,16,-917,105],[74,-1480,49,-1350,-33,-911,90],[68,-1467,37,-1337,-44,-899,58],[48,-1442,16,-1312,-46,-880,-10],[35,-1430,3,-1300,-60,-870,44],[49,-1415,24,-1285,-43,-856,128],[118,-1441,99,-1311,6,-884,149],[258,-1403,234,-1273,131,-838,74],[332,-1364,316,-1234,191,-806,107],[397,-1352,379,-1222,240,-802,117],[386,-1365,369,-1235,233,-815,117],[339,-1390,319,-1260,197,-824,70],[267,-1430,235,-1300,125,-868,89],[120,-1455,97,-1325,8,-889,108]],[[78,-1439,54,-1309,55,-864,28,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[75,-1433,48,-1303,60,-861,12,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[26,-1408,4,-1278,12,-844,77,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[-7,-1382,-28,-1252,-28,-814,80,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[25,-1364,-7,-1234,-4,-801,88,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[70,-1367,39,-1237,43,-812,68,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[128,-1332,111,-1202,102,-796,-1,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[294,-1301,273,-1171,209,-752,83,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[488,-1263,451,-1133,335,-740,171,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[550,-1244,516,-1114,396,-717,198,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[536,-1254,503,-1124,357,-730,192,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[485,-1251,446,-1121,329,-736,197,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[247,-1355,229,-1225,161,-825,71,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]],[118,-1414,98,-1284,86,-851,55,[],[-377,-57,100,-94,214,57,157,188,25,195,-100,283,-157,408,-195,509,-371,534,-408,471]]],[[53,-1402,36,-1272,8,-835,259],[38,-1401,23,-1271,-22,-825,207],[31,-1401,15,-1271,-5,-817,178],[23,-1400,5,-1270,-3,-801,36],[-23,-1375,-31,-1245,-70,-789,56],[36,-1387,21,-1257,-23,-793,-71],[95,-1363,83,-1233,38,-790,236],[184,-1311,172,-1181,118,-765,251],[241,-1249,235,-1119,176,-730,-26],[271,-1235,268,-1105,191,-710,-37],[297,-1234,286,-1104,204,-691,94],[252,-1260,241,-1130,195,-721,25],[157,-1299,145,-1169,81,-743,230],[79,-1364,65,-1234,5,-837,281]],[[4,-1427,3,-1297,14,-841,-43],[9,-1426,8,-1296,23,-837,-35],[18,-1427,18,-1297,27,-837,6],[16,-1427,18,-1297,30,-828,-28],[16,-1426,19,-1296,16,-826,74],[31,-1373,28,-1243,34,-791,30],[7,-1361,6,-1231,23,-780,-36],[-20,-1263,-20,-1133,1,-715,-29],[-42,-1220,-41,-1090,-23,-675,-11],[-47,-1186,-47,-1056,-31,-673,23],[-44,-1197,-44,-1067,-36,-675,77],[-40,-1231,-40,-1101,-35,-706,-32],[-27,-1296,-26,-1166,-13,-751,-7],[-16,-1362,-14,-1232,0,-808,-25]],[[-28,-1432,-18,-1302,1,-824,23],[-14,-1442,-4,-1312,17,-820,8],[-5,-1442,10,-1312,30,-825,31],[48,-1410,56,-1280,63,-781,50],[49,-1410,60,-1280,57,-791,56],[15,-1387,24,-1257,29,-774,-123],[-38,-1367,-39,-1237,-12,-755,37],[-199,-1300,-190,-1170,-129,-720,-5],[-303,-1267,-295,-1137,-196,-695,-34],[-366,-1224,-355,-1094,-244,-668,33],[-369,-1213,-357,-1083,-263,-643,-1],[-309,-1267,-297,-1137,-199,-697,-64],[-190,-1333,-177,-1203,-120,-752,13],[-71,-1367,-61,-1237,-32,-807,-7]],[[-63,-1458,-43,-1328,29,-880,-205],[-83,-1446,-54,-1316,-10,-863,-119],[-40,-1445,-14,-1315,52,-865,-175],[-35,-1412,-4,-1282,7,-828,-120],[-14,-1411,16,-1281,21,-823,-144],[-41,-1412,-18,-1282,9,-818,-118],[-141,-1390,-121,-1260,-67,-804,-127],[-324,-1334,-296,-1204,-178,-771,-181],[-439,-1312,-415,-1182,-276,-757,-121],[-486,-1311,-468,-1181,-314,-745,-175],[-487,-1334,-466,-1204,-306,-759,-178],[-429,-1334,-405,-1204,-275,-764,-175],[-250,-1369,-232,-1239,-108,-804,-177],[-109,-1445,-91,-1315,-5,-845,-73]],[[-74,-1474,-52,-1344,-27,-857,15],[-74,-1486,-50,-1356,-46,-895,-13],[-59,-1451,-36,-1321,-6,-855,-49],[-46,-1451,-22,-1321,1,-852,-42],[-44,-1462,-20,-1332,-9,-866,-1],[-68,-1451,-46,-1321,-75,-866,18],[-83,-1440,-74,-1310,-53,-861,-51],[-238,-1383,-213,-1253,-154,-811,-88],[-319,-1373,-293,-1243,-207,-820,-162],[-374,-1372,-345,-1242,-242,-814,-129],[-373,-1384,-343,-1254,-248,-827,-98],[-305,-1395,-281,-1265,-194,-840,-173],[-219,-1428,-192,-1298,-128,-859,-18],[-141,-1451,-111,-1321,-83,-875,-10]]],"Plate72/m-stab":[[[-3,-1591,-2,-1451,-12,-952,-21],[-15,-1565,-13,-1425,-15,-933,17],[-24,-1514,-22,-1374,-34,-896,-3],[-20,-1513,-21,-1373,-29,-892,13],[-45,-1501,-42,-1361,-43,-883,-48],[-28,-1513,-27,-1373,-37,-889,2],[-7,-1527,-6,-1387,-37,-892,-15],[10,-1489,12,-1349,-11,-857,-61],[17,-1489,22,-1349,9,-860,-15],[4,-1489,15,-1349,46,-862,-42],[4,-1489,15,-1349,36,-856,14],[8,-1489,17,-1349,36,-857,-56],[-9,-1502,-2,-1362,1,-895,39],[-13,-1514,-9,-1374,10,-911,35]],[[104,-1572,75,-1432,18,-932,1],[85,-1560,56,-1420,5,-925,18],[65,-1522,34,-1382,-22,-917,28],[40,-1522,8,-1382,-34,-903,51],[31,-1521,-2,-1381,-41,-892,193],[63,-1509,33,-1369,-21,-892,102],[133,-1496,107,-1356,45,-873,56],[252,-1483,226,-1343,119,-856,66],[330,-1457,310,-1317,178,-839,38],[371,-1457,354,-1317,240,-830,-23],[384,-1444,362,-1304,226,-828,-3],[334,-1470,314,-1330,185,-857,-10],[224,-1508,195,-1368,101,-888,6],[170,-1497,131,-1357,77,-888,21]],[[29,-1477,17,-1337,4,-878,-7],[31,-1490,15,-1350,-10,-893,9],[55,-1465,24,-1325,-67,-878,-96],[22,-1443,-7,-1303,-24,-853,281],[-27,-1459,-48,-1319,-112,-850,240],[49,-1443,21,-1303,-105,-901,142],[94,-1426,83,-1286,-30,-832,119],[228,-1391,219,-1251,136,-786,1],[370,-1366,356,-1226,191,-784,151],[445,-1345,429,-1205,237,-776,179],[430,-1347,416,-1207,211,-778,123],[386,-1405,368,-1265,232,-825,48],[173,-1491,163,-1351,54,-895,37],[100,-1523,78,-1383,14,-921,94]],[[94,-1516,67,-1376,70,-899,-75],[74,-1504,50,-1364,68,-886,-150],[74,-1491,47,-1351,64,-867,-60],[70,-1477,40,-1337,80,-860,-108],[70,-1453,39,-1313,81,-837,-170],[62,-1466,39,-1326,54,-853,-207],[107,-1439,89,-1299,103,-822,-227],[185,-1363,169,-1223,85,-799,108],[262,-1337,245,-1197,141,-763,173],[298,-1312,282,-1172,175,-759,4],[293,-1313,277,-1173,180,-766,14],[249,-1337,235,-1197,105,-758,281],[149,-1415,132,-1275,102,-836,-118],[88,-1454,67,-1314,76,-866,-100]],[[-7,-1475,-5,-1335,-6,-882,22],[-2,-1475,-1,-1335,-7,-885,40],[-8,-1462,-2,-1322,6,-862,4],[6,-1462,11,-1322,11,-858,-17],[-4,-1475,4,-1335,2,-867,18],[8,-1462,11,-1322,24,-850,-3],[-2,-1449,-1,-1309,21,-839,-20],[-15,-1399,-16,-1259,-17,-804,16],[-26,-1322,-29,-1182,5,-741,-245],[-53,-1296,-52,-1156,-14,-706,-165],[-43,-1309,-44,-1169,-7,-717,-139],[-38,-1298,-39,-1158,-8,-718,-245],[-40,-1411,-35,-1271,-27,-814,7],[-18,-1450,-15,-1310,-7,-861,-45]],[[-68,-1507,-48,-1367,-28,-879,-69],[-61,-1507,-39,-1367,-29,-864,-37],[-47,-1507,-20,-1367,-27,-856,-62],[-22,-1497,5,-1357,8,-859,-88],[-4,-1486,22,-1346,28,-850,-78],[-15,-1475,4,-1335,14,-828,-101],[-79,-1453,-67,-1313,-41,-800,-39],[-203,-1399,-190,-1259,-112,-792,-3],[-297,-1356,-285,-1216,-196,-756,-33],[-352,-1334,-340,-1194,-243,-736,-4],[-360,-1324,-345,-1184,-235,-744,-153],[-317,-1334,-301,-1194,-189,-741,-87],[-189,-1421,-169,-1281,-125,-800,-53],[-71,-1507,-56,-1367,-52,-871,-29]],[[-84,-1553,-58,-1413,-3,-914,-152],[-86,-1542,-56,-1402,-17,-903,-88],[-40,-1488,-13,-1348,11,-874,-55],[-40,-1498,-6,-1358,3,-869,-36],[-28,-1488,7,-1348,-7,-870,-51],[-23,-1476,-2,-1336,34,-867,-36],[-140,-1475,-117,-1335,-54,-840,-178],[-267,-1431,-248,-1291,-128,-814,-126],[-377,-1399,-361,-1259,-186,-802,-228],[-464,-1399,-443,-1259,-238,-801,-133],[-442,-1409,-425,-1269,-236,-807,-140],[-407,-1421,-384,-1281,-223,-826,-127],[-232,-1476,-207,-1336,-106,-852,-160],[-101,-1509,-79,-1369,-26,-886,-108]],[[-100,-1551,-72,-1411,-27,-897,-3],[-107,-1540,-75,-1400,-37,-885,-16],[-96,-1518,-63,-1378,-35,-880,-12],[-66,-1517,-37,-1377,11,-861,-57],[-69,-1517,-38,-1377,-7,-866,-73],[-54,-1517,-34,-1377,15,-854,-1],[-90,-1518,-77,-1378,-5,-861,-5],[-240,-1495,-210,-1355,-115,-859,25],[-286,-1450,-263,-1310,-146,-843,10],[-295,-1450,-280,-1310,-167,-831,-38],[-310,-1472,-290,-1332,-142,-868,22],[-288,-1472,-264,-1332,-169,-863,6],[-207,-1517,-175,-1377,-75,-895,-8],[-133,-1551,-101,-1411,-45,-911,5]]],"Plate72/w-stab":[[[-2,-1497,-1,-1367,-26,-930,38],[-6,-1484,-6,-1354,-19,-899,34],[-23,-1471,-21,-1341,-24,-894,-9],[-28,-1471,-27,-1341,-47,-894,-44],[-41,-1458,-38,-1328,-45,-891,5],[-37,-1457,-32,-1327,-28,-877,-23],[-32,-1431,-24,-1301,-35,-860,-12],[31,-1445,28,-1315,24,-870,-21],[42,-1432,41,-1302,-6,-854,24],[47,-1418,47,-1288,10,-850,112],[46,-1405,46,-1275,13,-843,62],[42,-1406,42,-1276,37,-865,-28],[31,-1458,28,-1328,23,-894,-1],[0,-1457,1,-1327,4,-890,-74]],[[64,-1479,44,-1349,5,-905,-52],[47,-1477,28,-1347,-10,-897,-41],[26,-1439,5,-1309,-46,-872,-97],[6,-1415,-16,-1285,-32,-860,-56],[3,-1414,-21,-1284,-48,-851,104],[44,-1439,20,-1309,-5,-865,-16],[94,-1414,78,-1284,55,-846,1],[229,-1401,206,-1271,90,-841,75],[315,-1388,295,-1258,159,-836,159],[345,-1388,330,-1258,187,-826,23],[364,-1375,343,-1245,189,-818,33],[304,-1389,287,-1259,172,-834,49],[197,-1440,172,-1310,98,-878,14],[102,-1452,79,-1322,23,-889,25]],[[104,-1447,73,-1317,77,-851,-39,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[55,-1447,33,-1317,23,-856,-78,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[62,-1396,30,-1266,-5,-826,8,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[30,-1384,0,-1254,-63,-800,123,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[24,-1350,-8,-1220,-83,-800,-166,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[71,-1342,39,-1212,-35,-787,-93,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[137,-1333,114,-1203,66,-766,43,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[260,-1293,239,-1163,156,-745,27,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[305,-1276,302,-1146,144,-750,70,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[393,-1268,384,-1138,203,-732,-16,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[413,-1265,397,-1135,229,-724,-5,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[372,-1288,353,-1158,217,-753,52,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[217,-1393,193,-1263,124,-822,32,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]],[118,-1407,91,-1277,83,-853,-54,[],[-341,-51,91,-85,193,51,142,170,23,176,-91,256,-142,369,-176,460,-335,483,-369,426]]],[[15,-1404,8,-1274,-22,-830,-89],[34,-1393,21,-1263,4,-841,-46],[-4,-1391,-12,-1261,-65,-830,-204],[15,-1392,-1,-1262,-48,-828,-77],[8,-1380,-7,-1250,-67,-824,26],[19,-1389,8,-1259,-44,-811,-46],[85,-1353,72,-1223,44,-792,-70],[160,-1302,148,-1172,80,-803,-153],[201,-1239,196,-1109,92,-748,156],[250,-1238,242,-1108,180,-756,-38],[229,-1237,225,-1107,146,-744,48],[207,-1263,201,-1133,122,-754,164],[124,-1352,112,-1222,48,-814,-98],[17,-1391,14,-1261,-23,-856,-172]],[[2,-1405,2,-1275,5,-843,-22],[-2,-1406,0,-1276,-12,-832,82],[5,-1405,7,-1275,-11,-820,32],[13,-1405,16,-1275,8,-812,34],[11,-1405,15,-1275,5,-821,59],[9,-1391,12,-1261,4,-799,75],[0,-1378,1,-1248,-10,-785,73],[-30,-1300,-27,-1170,-46,-753,129],[-48,-1248,-45,-1118,-65,-709,-28],[-65,-1222,-60,-1092,-58,-691,-95],[-61,-1235,-57,-1105,-74,-688,-115],[-61,-1235,-55,-1105,-56,-705,-56],[-30,-1326,-27,-1196,-49,-776,49],[-17,-1378,-14,-1248,-18,-806,16]],[[-39,-1419,-26,-1289,-9,-821,22],[-32,-1419,-17,-1289,-7,-819,54],[-4,-1428,11,-1298,19,-825,-16],[15,-1408,31,-1278,24,-817,133],[20,-1407,38,-1277,4,-799,-2],[-4,-1397,11,-1267,-11,-796,150],[-74,-1384,-63,-1254,-52,-781,54],[-177,-1285,-167,-1155,-95,-706,160],[-267,-1241,-259,-1111,-166,-662,62],[-317,-1242,-309,-1112,-204,-673,54],[-306,-1253,-299,-1123,-195,-685,79],[-253,-1263,-249,-1133,-150,-686,177],[-157,-1341,-143,-1211,-92,-770,126],[-66,-1428,-52,-1298,-27,-833,18]],[[-88,-1448,-62,-1318,-31,-860,-110],[-77,-1435,-50,-1305,-18,-853,-125],[-44,-1414,-17,-1284,3,-842,-98],[-10,-1413,15,-1283,16,-831,-51],[-8,-1414,20,-1284,13,-821,-70],[-25,-1391,-4,-1261,-1,-817,-75],[-142,-1391,-118,-1261,-76,-812,-185],[-266,-1357,-244,-1227,-143,-795,-105],[-372,-1335,-353,-1205,-213,-750,-171],[-419,-1335,-404,-1205,-228,-779,-232],[-415,-1323,-399,-1193,-233,-741,-179],[-347,-1345,-334,-1215,-195,-774,-230],[-195,-1403,-178,-1273,-79,-823,-202],[-70,-1447,-55,-1317,-10,-868,-69]],[[-87,-1448,-62,-1318,-48,-861,-8],[-73,-1459,-50,-1329,-49,-862,10],[-64,-1447,-39,-1317,-19,-852,-30],[-37,-1446,-16,-1316,-4,-835,6],[-33,-1447,-11,-1317,14,-849,20],[-39,-1446,-23,-1316,-6,-840,38],[-92,-1436,-77,-1306,-51,-840,16],[-217,-1389,-191,-1259,-135,-792,87],[-290,-1390,-263,-1260,-192,-826,84],[-312,-1391,-289,-1261,-193,-812,2],[-309,-1390,-285,-1260,-182,-809,-62],[-250,-1401,-233,-1271,-161,-808,-29],[-194,-1436,-164,-1306,-117,-846,-94],[-92,-1447,-71,-1317,-43,-862,48]]],"Plate72/m-cleave":[[[-6,-1557,-4,-1417,-19,-934,-4],[-8,-1556,-7,-1416,-27,-925,-1],[-14,-1530,-15,-1390,-27,-903,-13],[-21,-1516,-22,-1376,-39,-882,5],[-17,-1573,-20,-1433,-16,-877,-20],[33,-1571,20,-1431,-36,-875,-28],[30,-1579,21,-1439,-22,-874,-46],[51,-1545,43,-1405,7,-857,-20],[69,-1542,62,-1402,14,-862,-4],[49,-1465,49,-1325,39,-850,-21],[56,-1477,54,-1337,41,-865,-11],[36,-1477,38,-1337,27,-864,-12],[19,-1504,19,-1364,14,-887,-52],[10,-1517,8,-1377,4,-900,-15]],[[98,-1563,70,-1423,18,-936,19],[80,-1537,53,-1397,-3,-912,20],[64,-1524,33,-1384,-22,-899,78],[40,-1497,9,-1357,-45,-874,110],[22,-1498,-8,-1358,-66,-885,136],[60,-1563,29,-1423,-36,-867,86],[97,-1497,76,-1357,-3,-865,118],[192,-1458,171,-1318,86,-833,24],[280,-1457,258,-1317,138,-844,49],[323,-1457,303,-1317,174,-838,61],[322,-1445,300,-1305,179,-826,66],[300,-1483,275,-1343,169,-854,49],[203,-1498,173,-1358,105,-889,19],[165,-1550,125,-1410,55,-912,27]],[[43,-1468,27,-1328,23,-884,-109],[55,-1457,32,-1317,47,-890,-161],[50,-1453,20,-1313,22,-872,-53],[21,-1451,-8,-1311,13,-863,84,[[-154,-1240,-86,-1290,-24,-1296,26,-1284,95,-1246,120,-1159,-154,-1147]]],[23,-1458,-10,-1318,18,-845,70,[[148,-1561,280,-1561,280,-1267,92,-1249,124,-1305,142,-1342],[-183,-1224,-133,-1280,-70,-1311,-14,-1311,49,-1299,92,-1311,117,-1299,173,-1211,-164,-1180]]],[18,-1413,-4,-1273,10,-835,61,[[171,-1588,265,-1588,265,-1200,96,-1200,109,-1257,140,-1313],[-154,-1156,-104,-1231,-42,-1275,8,-1281,65,-1281,109,-1300,140,-1281,140,-1163,-172,-1113]]],[102,-1412,81,-1272,61,-829,39,[[328,-1574,372,-1574,372,-1186,153,-1180,190,-1299,228,-1317,265,-1392],[-41,-1154,16,-1242,71,-1279,153,-1286,203,-1311,247,-1292,259,-1142,-66,-1123]]],[171,-1385,162,-1245,92,-807,44,[[55,-1187,180,-1243,255,-1249,311,-1281,362,-1337,455,-1400,455,-1144,61,-1124],[36,-1118,105,-1199,155,-1237,180,-1243,261,-1249,280,-1156,211,-1106,17,-1093]]],[312,-1381,293,-1241,170,-797,61],[352,-1386,337,-1246,179,-792,79],[338,-1386,325,-1246,174,-797,62],[321,-1397,301,-1257,188,-814,30],[162,-1502,146,-1362,111,-897,-16],[127,-1513,97,-1373,87,-920,9]],[[18,-1499,10,-1359,-23,-914,87],[88,-1487,61,-1347,37,-898,102],[78,-1487,49,-1347,56,-899,-3],[48,-1501,23,-1361,27,-902,44],[121,-1489,77,-1349,25,-896,24],[104,-1462,69,-1322,27,-885,37],[66,-1460,53,-1320,44,-870,47],[129,-1397,117,-1257,64,-813,104],[193,-1357,179,-1217,108,-787,99],[229,-1331,214,-1191,140,-771,120],[165,-1319,165,-1179,87,-772,87],[197,-1319,183,-1179,95,-760,248],[138,-1422,118,-1282,27,-855,254],[70,-1474,52,-1334,7,-901,196]],[[-22,-1479,-16,-1339,-12,-905,-15],[-16,-1478,-10,-1338,-9,-899,-24],[-2,-1478,2,-1338,-10,-894,24],[6,-1466,11,-1326,4,-875,36],[40,-1500,38,-1360,22,-881,25],[-18,-1524,-8,-1384,11,-882,-8],[-2,-1455,-1,-1315,-18,-862,-9],[-27,-1388,-26,-1248,-21,-793,1],[-59,-1350,-54,-1210,-59,-781,28],[-71,-1324,-66,-1184,-64,-759,46],[-60,-1337,-57,-1197,-74,-745,24],[-41,-1325,-41,-1185,2,-741,0],[-37,-1427,-32,-1287,-30,-793,-62],[-26,-1491,-20,-1351,-27,-885,102]],[[-75,-1499,-52,-1359,-14,-906,-43],[-54,-1488,-34,-1348,-13,-899,-90],[-42,-1477,-16,-1337,-4,-908,-50],[2,-1498,23,-1358,22,-908,-49],[11,-1487,33,-1347,26,-898,-32],[-8,-1487,10,-1347,23,-895,-83],[-74,-1466,-58,-1326,-32,-878,-50],[-170,-1408,-155,-1268,-100,-827,-1],[-258,-1363,-242,-1223,-157,-802,-47],[-276,-1363,-267,-1223,-167,-796,-13],[-285,-1374,-273,-1234,-176,-814,-41],[-247,-1385,-235,-1245,-117,-802,-221],[-168,-1443,-146,-1303,-91,-852,-155],[-88,-1499,-68,-1359,-20,-906,-127]],[[-89,-1528,-62,-1388,-30,-908,-70],[-68,-1528,-42,-1388,-11,-907,-59],[-67,-1517,-33,-1377,-13,-897,-65],[-16,-1483,12,-1343,11,-872,-67],[-2,-1484,26,-1344,35,-872,-70],[-14,-1554,7,-1414,24,-865,-22],[-124,-1473,-98,-1333,-59,-865,-115],[-212,-1449,-193,-1309,-118,-859,-77],[-308,-1426,-290,-1286,-196,-845,-105],[-370,-1437,-350,-1297,-234,-850,-118],[-389,-1437,-363,-1297,-240,-860,-39],[-333,-1438,-310,-1298,-189,-859,-178],[-206,-1483,-179,-1343,-83,-912,-281],[-125,-1528,-95,-1388,-67,-938,-120]],[[-90,-1537,-64,-1397,-15,-928,-107],[-76,-1537,-52,-1397,-6,-934,-99],[-78,-1514,-49,-1374,-10,-908,-133],[-66,-1502,-37,-1362,-8,-878,-64],[-37,-1587,-13,-1447,6,-872,-97],[-87,-1563,-57,-1423,10,-868,-56],[-63,-1571,-51,-1431,-17,-869,-71],[-176,-1481,-152,-1341,-75,-870,-160],[-222,-1480,-201,-1340,-106,-875,-143],[-275,-1468,-249,-1328,-129,-873,-122],[-246,-1468,-226,-1328,-121,-874,-157],[-234,-1480,-211,-1340,-101,-876,-192],[-156,-1514,-131,-1374,-47,-922,-153],[-116,-1527,-87,-1387,-35,-944,-130]]],"Plate72/w-cleave":[[[14,-1479,11,-1349,-7,-892,39],[12,-1467,8,-1337,-1,-886,4],[-9,-1454,-11,-1324,-16,-865,23],[21,-1428,10,-1298,-37,-856,29],[31,-1481,16,-1351,-34,-850,22],[31,-1474,19,-1344,-40,-846,15],[30,-1488,22,-1358,-14,-856,21],[78,-1450,63,-1320,6,-827,22],[58,-1466,53,-1336,18,-836,-10],[53,-1402,52,-1272,59,-835,-8],[30,-1389,34,-1259,32,-819,-4],[27,-1402,30,-1272,26,-852,-64],[8,-1441,10,-1311,9,-861,-41],[-11,-1466,-7,-1336,-23,-876,5]],[[94,-1482,67,-1352,11,-910,97],[81,-1456,54,-1326,-15,-879,94],[60,-1456,31,-1326,-16,-872,-4],[21,-1430,-4,-1300,-30,-858,64],[-11,-1430,-32,-1300,-41,-864,45],[82,-1481,46,-1351,-33,-864,29],[69,-1480,55,-1350,-8,-860,47],[195,-1404,172,-1274,78,-838,87],[254,-1391,236,-1261,130,-834,93],[301,-1391,282,-1261,143,-830,109],[305,-1390,284,-1260,147,-832,101],[260,-1404,242,-1274,138,-838,123],[172,-1430,148,-1300,74,-863,36],[112,-1455,85,-1325,21,-874,77]],[[62,-1416,42,-1286,46,-840,-84,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[43,-1411,24,-1281,35,-837,-122,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[44,-1405,17,-1275,7,-830,-103,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[23,-1383,-5,-1253,1,-808,8,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[-1,-1382,-27,-1252,-9,-802,55,[[111,-1562,336,-1562,365,-1122,49,-1128,38,-1207,89,-1246,100,-1291,117,-1297]],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[18,-1392,-2,-1262,12,-802,-9,[[131,-1550,367,-1550,390,-1151,24,-1134,24,-1207,75,-1235,120,-1280,131,-1297]],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[58,-1343,48,-1213,10,-795,-17,[[184,-1550,381,-1550,398,-1145,38,-1145,49,-1218,100,-1246,139,-1274,162,-1297,173,-1342]],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[202,-1332,183,-1202,125,-772,-15,[[446,-1376,564,-1376,581,-1122,266,-1117,294,-1196,322,-1213,345,-1258,373,-1269]],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[291,-1301,273,-1171,163,-763,-32,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[340,-1304,323,-1174,212,-758,-6,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[315,-1309,303,-1179,197,-761,33,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[346,-1321,316,-1191,210,-770,-27,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[159,-1422,142,-1292,120,-849,-100,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]],[104,-1448,79,-1318,80,-868,-97,[],[-338,-51,90,-84,191,51,141,169,23,174,-90,253,-141,366,-174,456,-332,478,-366,422]]],[[54,-1411,38,-1281,28,-862,80],[40,-1411,25,-1281,41,-861,49],[29,-1411,13,-1281,23,-841,11],[1,-1411,-11,-1281,-17,-827,142],[-2,-1413,-15,-1283,-19,-824,124],[30,-1438,15,-1308,-8,-814,125],[22,-1337,20,-1207,6,-801,213],[115,-1311,105,-1181,65,-762,200],[190,-1261,175,-1131,99,-741,141],[221,-1246,206,-1116,116,-704,253],[205,-1247,192,-1117,125,-731,169],[145,-1260,142,-1130,74,-728,275],[72,-1337,67,-1207,28,-810,88],[53,-1387,40,-1257,3,-848,253]],[[-1,-1415,-1,-1285,-11,-812,49],[-1,-1415,0,-1285,-8,-810,27],[-10,-1403,-3,-1273,-13,-808,-1],[12,-1402,15,-1272,22,-794,5],[-25,-1391,-11,-1261,18,-799,1],[-30,-1398,-17,-1268,21,-787,-31],[-35,-1365,-26,-1235,0,-783,-56],[0,-1339,-5,-1209,-6,-762,37],[-18,-1276,-22,-1146,-24,-704,33],[-45,-1263,-46,-1133,-43,-691,83],[-41,-1252,-42,-1122,-39,-658,-126],[-39,-1251,-39,-1121,-64,-769,0],[-26,-1353,-24,-1223,-14,-858,0],[9,-1427,6,-1297,-11,-793,56]],[[-56,-1434,-38,-1304,-5,-848,-83],[-30,-1434,-16,-1304,1,-839,-66],[-13,-1424,4,-1294,16,-829,-25],[10,-1412,27,-1282,26,-833,-95],[-18,-1390,9,-1260,44,-830,-71],[-27,-1428,-5,-1298,11,-823,-83],[-113,-1400,-87,-1270,-12,-811,-93],[-156,-1335,-143,-1205,-75,-777,-94],[-203,-1311,-198,-1181,-111,-745,-115],[-270,-1289,-259,-1159,-160,-724,-167],[-253,-1289,-245,-1159,-145,-728,-107],[-219,-1300,-211,-1170,-102,-735,-218],[-156,-1367,-136,-1237,-83,-799,-218],[-74,-1434,-57,-1304,-27,-841,-119]],[[-104,-1469,-73,-1339,-38,-904,-109],[-92,-1458,-61,-1328,-33,-897,-78],[-60,-1436,-29,-1306,-10,-885,-202],[-28,-1389,2,-1259,7,-863,-164],[-20,-1445,11,-1315,26,-852,-20],[-26,-1446,-3,-1316,18,-862,-90],[-117,-1400,-93,-1270,-42,-863,-175],[-241,-1366,-212,-1236,-141,-827,-210],[-329,-1367,-302,-1237,-188,-823,-190],[-395,-1344,-364,-1214,-238,-802,-189],[-388,-1356,-357,-1226,-228,-811,-220],[-312,-1367,-290,-1237,-184,-820,-155],[-218,-1423,-187,-1293,-113,-860,-197],[-117,-1458,-89,-1328,-47,-893,-131]],[[-104,-1473,-75,-1343,-30,-889,-42],[-82,-1462,-56,-1332,-23,-889,31],[-89,-1440,-58,-1310,-37,-870,-24],[-59,-1461,-32,-1331,-8,-865,-12],[-61,-1488,-32,-1358,-1,-858,16],[-115,-1501,-78,-1371,-23,-851,-29],[-137,-1498,-107,-1368,-26,-866,-10],[-194,-1460,-165,-1330,-105,-854,-94],[-235,-1403,-209,-1273,-124,-852,-44],[-263,-1393,-237,-1263,-138,-839,-15],[-259,-1393,-233,-1263,-134,-836,-89],[-241,-1393,-214,-1263,-130,-845,58],[-157,-1450,-131,-1320,-67,-884,12],[-120,-1450,-90,-1320,-36,-890,-43]]],"Plate72/m-heavySweep":[[[-3,-1564,-2,-1424,-7,-934,7],[-3,-1566,-4,-1426,-10,-939,3],[-12,-1551,-13,-1411,-13,-936,17],[-23,-1538,-23,-1398,-30,-908,-14],[-40,-1526,-37,-1386,-36,-901,-1],[-51,-1513,-43,-1373,-34,-915,-78],[-23,-1513,-18,-1373,-14,-900,-5],[10,-1500,12,-1360,11,-881,-11],[12,-1487,19,-1347,-2,-871,-1],[42,-1474,44,-1334,26,-865,-26],[45,-1461,46,-1321,33,-872,26],[19,-1461,24,-1321,9,-874,12],[-1,-1512,4,-1372,2,-899,45],[-19,-1513,-13,-1373,-16,-912,-42]],[[105,-1566,76,-1426,13,-950,5],[94,-1553,63,-1413,13,-947,11],[58,-1527,28,-1387,-12,-921,-18],[36,-1514,5,-1374,-51,-904,15],[27,-1501,-5,-1361,-24,-899,53],[40,-1514,13,-1374,-30,-910,-6],[90,-1526,68,-1386,19,-902,98],[182,-1488,158,-1348,71,-874,13],[259,-1501,235,-1361,126,-873,-3],[277,-1476,259,-1336,156,-869,-18],[296,-1474,272,-1334,161,-862,-13],[263,-1474,240,-1334,141,-869,-12],[187,-1514,157,-1374,86,-899,-2],[123,-1540,93,-1400,24,-915,50]],[[60,-1476,40,-1336,37,-895,-131],[37,-1469,19,-1329,22,-891,-152],[13,-1452,-7,-1312,-34,-872,21],[-19,-1449,-38,-1309,-33,-864,65],[-27,-1457,-48,-1317,-9,-855,50],[-12,-1458,-28,-1318,-1,-861,30],[59,-1445,46,-1305,42,-842,-24],[95,-1425,98,-1285,38,-827,-55],[189,-1419,190,-1279,88,-808,-7],[237,-1418,238,-1278,111,-804,102],[268,-1424,260,-1284,137,-806,117],[249,-1438,236,-1298,134,-820,86],[156,-1437,137,-1297,52,-851,49],[102,-1462,77,-1322,27,-885,13]],[[58,-1494,40,-1354,16,-908,82],[89,-1494,61,-1354,51,-900,18],[75,-1507,47,-1367,45,-905,4],[46,-1482,22,-1342,-6,-868,68],[37,-1469,13,-1329,-15,-857,91],[50,-1456,28,-1316,0,-857,34],[80,-1443,61,-1303,36,-873,-31],[158,-1417,134,-1277,103,-819,-35],[176,-1405,159,-1265,96,-809,86],[212,-1404,192,-1264,116,-802,146],[182,-1379,169,-1239,95,-787,95],[201,-1405,178,-1265,115,-801,90],[139,-1469,115,-1329,81,-865,62],[93,-1483,69,-1343,46,-888,153]],[[-27,-1488,-20,-1348,-32,-887,58],[-20,-1476,-13,-1336,-44,-874,38],[-13,-1475,-6,-1335,-53,-858,127],[-11,-1475,-2,-1335,-32,-857,124],[2,-1463,9,-1323,0,-854,-69],[-9,-1450,-1,-1310,-2,-845,-69],[-9,-1438,-6,-1298,9,-849,-51],[-32,-1398,-29,-1258,-43,-822,32],[-61,-1385,-55,-1245,-59,-804,-2],[-45,-1372,-47,-1232,-43,-790,-46],[-52,-1372,-51,-1232,-24,-773,-150],[-63,-1385,-58,-1245,-73,-761,-4],[-54,-1449,-45,-1309,-51,-839,6],[-37,-1489,-29,-1349,-13,-873,2]],[[-56,-1521,-39,-1381,2,-893,-45],[-47,-1511,-28,-1371,1,-885,-75],[-35,-1499,-11,-1359,-3,-854,-133],[-22,-1477,5,-1337,20,-841,-206],[6,-1478,29,-1338,16,-853,-118],[2,-1477,18,-1337,15,-855,-61],[-57,-1445,-43,-1305,-21,-840,-35],[-162,-1422,-144,-1282,-94,-812,4],[-221,-1390,-207,-1250,-137,-792,-36],[-240,-1378,-231,-1238,-140,-777,-13],[-252,-1369,-239,-1229,-134,-773,-84],[-232,-1390,-217,-1250,-100,-799,-173],[-130,-1466,-115,-1326,-35,-844,-241],[-89,-1509,-68,-1369,-22,-879,-110]],[[-76,-1521,-52,-1381,-35,-882,-85],[-97,-1511,-64,-1371,-54,-879,-113],[-56,-1510,-25,-1370,9,-865,-77],[-28,-1510,3,-1370,48,-875,-63],[-5,-1498,24,-1358,48,-872,-87],[-40,-1488,-11,-1348,18,-856,-117],[-92,-1467,-71,-1327,-27,-858,-89],[-209,-1443,-183,-1303,-146,-833,-91],[-265,-1444,-247,-1304,-160,-838,-85],[-314,-1433,-295,-1293,-191,-832,-109],[-327,-1433,-304,-1293,-199,-836,-39],[-303,-1445,-277,-1305,-174,-846,-149],[-183,-1466,-157,-1326,-94,-867,-126],[-119,-1488,-90,-1348,-54,-905,-65]],[[-96,-1570,-68,-1430,-13,-946,-74],[-92,-1537,-64,-1397,-12,-935,-78],[-56,-1526,-33,-1386,26,-912,-141],[-51,-1537,-26,-1397,7,-908,1],[-49,-1513,-22,-1373,21,-894,-2],[-54,-1526,-32,-1386,5,-905,-15],[-83,-1537,-63,-1397,12,-915,-85],[-167,-1470,-141,-1330,-68,-858,-126],[-201,-1480,-178,-1340,-66,-875,-141],[-219,-1492,-198,-1352,-83,-880,-119],[-222,-1480,-200,-1340,-85,-871,-91],[-189,-1480,-169,-1340,-67,-867,-61],[-131,-1503,-109,-1363,-25,-901,-145],[-109,-1548,-81,-1408,-15,-945,-108]]],"Plate72/w-heavySweep":[[[-1,-1472,-1,-1342,-10,-885,10],[-1,-1471,-2,-1341,-17,-875,29],[-28,-1459,-25,-1329,-29,-861,31],[-31,-1446,-29,-1316,-31,-842,36],[-22,-1446,-24,-1316,-26,-837,-11],[-25,-1434,-24,-1304,-34,-829,34],[-32,-1433,-25,-1303,-51,-831,31],[22,-1422,21,-1292,11,-835,25],[40,-1423,40,-1293,23,-840,27],[48,-1409,48,-1279,48,-833,6],[44,-1409,45,-1279,34,-848,214],[36,-1422,37,-1292,26,-844,22],[13,-1433,14,-1303,23,-851,-6],[3,-1446,3,-1316,4,-866,-13]],[[71,-1460,50,-1330,-2,-877,82],[67,-1447,44,-1317,-12,-863,60],[46,-1410,21,-1280,-18,-841,-10],[33,-1423,5,-1293,-3,-854,-196],[25,-1386,-4,-1256,6,-838,-131],[46,-1410,19,-1280,18,-847,-182],[80,-1411,60,-1281,-5,-826,24],[186,-1398,160,-1268,71,-833,104],[217,-1411,201,-1281,113,-834,30],[270,-1410,251,-1280,133,-831,99],[296,-1397,269,-1267,139,-818,85],[239,-1410,219,-1280,119,-839,97],[186,-1447,156,-1317,69,-872,67],[115,-1461,87,-1331,43,-891,42]],[[49,-1415,32,-1285,38,-848,-184,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[46,-1418,27,-1288,29,-844,-116,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[38,-1403,13,-1273,-2,-839,35,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[22,-1367,-6,-1237,3,-804,59,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[58,-1375,18,-1245,11,-817,40,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[67,-1375,33,-1245,10,-818,27,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[109,-1341,83,-1211,19,-806,-34,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[174,-1319,155,-1189,71,-789,-25,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[334,-1330,295,-1200,205,-786,-67,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[343,-1324,313,-1194,192,-776,-175,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[366,-1324,330,-1194,238,-774,-21,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[335,-1319,298,-1189,192,-792,9,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[138,-1398,122,-1268,76,-834,-99,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]],[109,-1409,82,-1279,52,-867,-79,[],[-339,-51,90,-85,192,51,141,169,23,175,-90,254,-141,367,-175,457,-333,480,-367,423]]],[[44,-1385,30,-1255,4,-830,221],[-13,-1386,-14,-1256,-17,-830,-26],[25,-1361,10,-1231,-13,-810,-24],[-4,-1384,-15,-1254,-37,-804,113],[24,-1397,5,-1267,-10,-803,75],[31,-1384,14,-1254,0,-789,12],[55,-1372,42,-1242,38,-802,131],[75,-1310,71,-1180,9,-765,-16],[122,-1284,117,-1154,26,-732,273],[128,-1284,127,-1154,45,-730,201],[109,-1284,113,-1154,66,-732,107],[119,-1309,115,-1179,90,-760,64],[67,-1347,60,-1217,28,-799,74],[35,-1409,26,-1279,-18,-856,281]],[[-8,-1400,-6,-1270,-9,-819,-17],[-8,-1399,-5,-1269,-17,-817,130],[5,-1399,7,-1269,4,-794,34],[7,-1388,11,-1258,3,-787,17],[11,-1375,15,-1245,5,-781,-23],[5,-1349,9,-1219,3,-756,-33],[-5,-1349,-3,-1219,19,-755,-108],[-24,-1326,-23,-1196,-25,-742,17],[-41,-1299,-40,-1169,-35,-717,-53],[-56,-1275,-54,-1145,-52,-678,-119],[-57,-1287,-54,-1157,-41,-700,-192],[-45,-1287,-44,-1157,-48,-681,42],[-37,-1375,-32,-1245,-40,-771,-28],[-9,-1424,-8,-1294,-12,-835,-4]],[[-39,-1425,-26,-1295,-2,-799,-71],[-41,-1435,-24,-1305,8,-808,-114],[-18,-1425,0,-1295,18,-784,-187],[2,-1413,22,-1283,19,-810,-158],[17,-1402,36,-1272,18,-807,-119],[7,-1391,21,-1261,24,-791,-126],[-47,-1391,-35,-1261,0,-792,-121],[-148,-1336,-132,-1206,-75,-738,-89],[-218,-1313,-202,-1183,-126,-723,-95],[-252,-1302,-237,-1172,-134,-709,-71],[-258,-1302,-240,-1172,-148,-716,-97],[-227,-1313,-210,-1183,-122,-719,-122],[-109,-1370,-98,-1240,-60,-772,-34],[-55,-1435,-42,-1305,10,-821,-118]],[[-83,-1445,-57,-1315,-23,-866,-73],[-90,-1423,-59,-1293,-18,-863,-161],[-55,-1424,-25,-1294,-4,-836,-67],[-23,-1422,5,-1292,25,-829,-5],[0,-1411,25,-1281,40,-824,-101],[-34,-1411,-8,-1281,12,-833,-59],[-103,-1411,-79,-1281,-14,-832,-136],[-207,-1388,-180,-1258,-115,-814,-150],[-281,-1355,-256,-1225,-149,-802,-141],[-344,-1355,-314,-1225,-193,-792,-152],[-356,-1376,-322,-1246,-198,-802,-176],[-276,-1388,-253,-1258,-147,-810,-208],[-174,-1422,-149,-1292,-63,-840,-198],[-94,-1445,-70,-1315,-8,-876,-165]],[[-90,-1477,-64,-1347,-42,-880,-78],[-71,-1444,-48,-1314,-22,-872,-68],[-72,-1443,-46,-1313,-29,-865,-37],[-61,-1431,-34,-1301,-9,-846,-19],[-56,-1420,-29,-1290,-6,-838,-20],[-86,-1420,-56,-1290,-27,-853,-57],[-90,-1421,-68,-1291,-29,-840,-101],[-168,-1410,-140,-1280,-94,-825,-118],[-219,-1398,-190,-1268,-112,-823,-104],[-224,-1386,-199,-1256,-102,-806,-15],[-227,-1387,-201,-1257,-118,-813,-76],[-196,-1398,-173,-1268,-108,-829,-57],[-147,-1432,-120,-1302,-67,-852,-45],[-111,-1432,-83,-1302,-39,-861,-11]]],"Plate72/m-halfThrust":[[[5,-1571,4,-1431,-14,-943,-4],[-8,-1559,-7,-1419,-21,-937,7],[-24,-1532,-22,-1392,-27,-915,14],[-37,-1520,-34,-1380,-40,-906,-16],[-35,-1518,-33,-1378,-51,-896,-8],[-45,-1518,-39,-1378,-46,-898,-29],[-6,-1532,-5,-1392,-12,-901,-22],[21,-1505,20,-1365,6,-883,-19],[25,-1493,29,-1353,23,-873,-49],[41,-1506,43,-1366,23,-892,-30],[42,-1493,44,-1353,29,-879,-36],[34,-1494,36,-1354,21,-880,-11],[10,-1545,12,-1405,0,-928,0],[-6,-1545,-3,-1405,-16,-921,-9]],[[98,-1548,70,-1408,2,-929,11],[80,-1536,53,-1396,-24,-923,51],[58,-1523,29,-1383,-50,-898,26],[23,-1522,-5,-1382,-71,-894,53],[18,-1495,-11,-1355,-70,-884,38],[39,-1509,14,-1369,-34,-884,-7],[133,-1497,106,-1357,7,-875,64],[235,-1483,210,-1343,96,-860,69],[324,-1458,301,-1318,175,-845,42],[370,-1469,348,-1329,228,-858,53],[381,-1456,355,-1316,224,-851,52],[337,-1470,312,-1330,200,-869,14],[228,-1523,195,-1383,104,-903,46],[130,-1522,100,-1382,34,-907,32]],[[73,-1526,50,-1386,7,-909,8],[51,-1511,29,-1371,32,-909,-105],[54,-1494,24,-1354,-6,-892,-42],[31,-1468,-1,-1328,-18,-875,-112],[2,-1473,-26,-1333,-31,-854,-173],[52,-1460,23,-1320,-17,-852,-109],[149,-1442,121,-1302,57,-830,-129],[271,-1410,246,-1270,121,-815,161],[377,-1405,355,-1265,192,-797,158],[455,-1384,428,-1244,239,-784,152],[482,-1385,447,-1245,268,-784,149],[383,-1376,360,-1236,193,-773,86],[204,-1450,183,-1310,113,-873,-85],[104,-1487,80,-1347,58,-908,-97]],[[30,-1505,19,-1365,8,-900,146],[11,-1490,3,-1350,-40,-889,168],[-2,-1478,-11,-1338,-35,-883,77],[-7,-1477,-18,-1337,-35,-873,48],[13,-1477,-5,-1337,17,-863,-102],[47,-1465,28,-1325,48,-858,-28],[92,-1439,77,-1299,65,-837,186],[193,-1413,172,-1273,120,-812,139],[215,-1374,205,-1234,113,-784,181],[269,-1347,255,-1207,179,-764,95],[254,-1335,242,-1195,168,-762,83],[205,-1362,197,-1222,121,-787,154],[134,-1465,118,-1325,67,-866,121],[67,-1503,51,-1363,35,-894,159]],[[-12,-1491,-9,-1351,-2,-891,5],[10,-1493,9,-1353,17,-903,13],[6,-1467,9,-1327,23,-869,48],[-5,-1479,3,-1339,2,-871,104],[15,-1466,19,-1326,1,-858,78],[-10,-1452,-2,-1312,-1,-840,122],[-20,-1439,-15,-1299,-3,-837,9],[-16,-1388,-17,-1248,-29,-797,99],[-50,-1349,-48,-1209,-46,-765,-3],[-85,-1310,-76,-1170,-63,-735,4],[-76,-1310,-70,-1170,-58,-732,-3],[-55,-1323,-51,-1183,-22,-749,-44],[-37,-1440,-33,-1300,-24,-843,-32],[-29,-1479,-23,-1339,-30,-883,-61]],[[-66,-1530,-46,-1390,14,-904,-46],[-64,-1520,-41,-1380,9,-897,-51],[-61,-1508,-31,-1368,3,-886,-81],[-35,-1497,-5,-1357,24,-867,-29],[-39,-1476,-4,-1336,20,-845,-71],[-35,-1464,-11,-1324,23,-834,-92],[-93,-1442,-76,-1302,-25,-826,-67],[-224,-1398,-202,-1258,-124,-784,-30],[-296,-1376,-280,-1236,-176,-786,-75],[-339,-1354,-325,-1214,-213,-759,-66],[-348,-1344,-330,-1204,-219,-750,-54],[-312,-1355,-293,-1215,-206,-775,-78],[-169,-1420,-152,-1280,-76,-822,-129],[-79,-1497,-62,-1357,-10,-856,-61]],[[-76,-1540,-52,-1400,-34,-918,7],[-75,-1538,-47,-1398,-37,-905,-8],[-72,-1516,-37,-1376,-25,-893,-31],[-46,-1494,-11,-1354,-30,-879,17],[-15,-1482,16,-1342,15,-861,-45],[-19,-1482,2,-1342,15,-859,7],[-97,-1471,-82,-1331,-33,-862,-6],[-290,-1462,-260,-1322,-176,-862,-3],[-373,-1438,-352,-1298,-245,-841,-82],[-458,-1438,-431,-1298,-287,-847,-35],[-437,-1427,-413,-1287,-265,-833,-40],[-386,-1460,-362,-1320,-237,-857,-70],[-206,-1484,-184,-1344,-100,-882,17],[-88,-1538,-68,-1398,-17,-926,-26]],[[-72,-1542,-50,-1402,10,-926,-23],[-87,-1543,-60,-1403,-1,-926,-24],[-85,-1553,-54,-1413,-13,-921,-44],[-60,-1530,-32,-1390,9,-886,-80],[-49,-1509,-22,-1369,19,-886,-13],[-66,-1496,-42,-1356,10,-875,-40],[-113,-1498,-92,-1358,-27,-879,-52],[-217,-1475,-189,-1335,-100,-856,-60],[-281,-1486,-255,-1346,-142,-872,-17],[-328,-1474,-299,-1334,-157,-870,-106],[-306,-1486,-281,-1346,-148,-860,-42],[-271,-1474,-248,-1334,-127,-861,-105],[-184,-1508,-156,-1368,-90,-896,-71],[-111,-1542,-84,-1402,-38,-929,-80]]],"Plate72/w-halfThrust":[[[-12,-1498,-9,-1368,-6,-913,-5],[-14,-1498,-12,-1368,-26,-898,0],[-22,-1484,-20,-1354,-35,-878,2],[-39,-1460,-36,-1330,-50,-867,11],[-48,-1460,-43,-1330,-51,-865,3],[-33,-1459,-29,-1329,-42,-862,-13],[-30,-1459,-23,-1329,-35,-866,16],[16,-1434,17,-1304,11,-855,31],[33,-1435,34,-1305,40,-871,26],[44,-1422,45,-1292,46,-858,14],[61,-1434,57,-1304,68,-867,12],[61,-1409,55,-1279,74,-858,-16],[48,-1422,40,-1292,47,-860,-8],[29,-1435,23,-1305,24,-885,6]],[[72,-1468,50,-1338,-23,-900,93],[53,-1471,33,-1341,-40,-897,89],[45,-1458,20,-1328,-61,-883,88],[28,-1421,1,-1291,-80,-861,114],[10,-1420,-15,-1290,-93,-864,82],[51,-1419,24,-1289,-55,-857,69],[111,-1420,89,-1290,-4,-863,92],[201,-1408,183,-1278,92,-863,115],[274,-1394,260,-1264,133,-845,142],[334,-1382,317,-1252,197,-835,123],[351,-1382,328,-1252,201,-835,105],[318,-1394,294,-1264,193,-866,84],[249,-1410,210,-1280,121,-872,137],[188,-1426,144,-1296,71,-886,103]],[[72,-1439,49,-1309,54,-857,-124,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[57,-1418,35,-1288,41,-848,-127,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[40,-1387,14,-1257,21,-836,-138,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[12,-1375,-14,-1245,-7,-826,-50,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[-2,-1366,-27,-1236,-17,-806,-17,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[34,-1363,11,-1233,11,-807,-88,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[122,-1333,100,-1203,89,-792,-120,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[281,-1311,251,-1181,176,-760,68,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[351,-1305,330,-1175,208,-777,50,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[380,-1278,367,-1148,230,-750,-24,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[414,-1281,391,-1151,234,-757,-62,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[399,-1281,368,-1151,263,-765,40,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[181,-1396,164,-1266,111,-847,-103,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]],[102,-1439,79,-1309,33,-863,-35,[],[-364,-55,97,-91,206,55,152,182,24,188,-97,273,-152,395,-188,492,-358,516,-395,455]]],[[51,-1424,35,-1294,5,-844,229],[0,-1399,-5,-1269,-33,-807,133],[-9,-1410,-15,-1280,-11,-791,-149],[-7,-1397,-17,-1267,-22,-790,-45],[10,-1398,-6,-1268,0,-809,-58],[-2,-1372,-9,-1242,-21,-778,-33],[68,-1371,58,-1241,31,-782,107],[132,-1345,124,-1215,47,-772,281],[202,-1307,193,-1177,127,-764,172],[223,-1282,217,-1152,125,-746,100],[200,-1283,199,-1153,90,-751,157],[196,-1295,188,-1165,91,-745,262],[87,-1322,82,-1192,-9,-792,275],[51,-1398,39,-1268,4,-807,161]],[[-17,-1391,-13,-1261,-31,-799,42],[-13,-1402,-9,-1272,-31,-810,83],[-26,-1402,-15,-1272,-25,-784,-4],[-7,-1390,1,-1260,-27,-773,23],[-1,-1376,6,-1246,-18,-761,19],[-1,-1376,4,-1246,-10,-758,16],[5,-1376,5,-1246,-19,-782,-1],[-26,-1326,-24,-1196,-47,-736,13],[-41,-1275,-40,-1145,-57,-687,33],[-49,-1250,-48,-1120,-63,-689,80],[-49,-1263,-48,-1133,-63,-684,40],[-57,-1264,-53,-1134,-69,-692,96],[-26,-1303,-24,-1173,-45,-727,52],[-16,-1391,-13,-1261,-29,-789,19]],[[-41,-1420,-27,-1290,-24,-815,-29],[-42,-1409,-25,-1279,-24,-801,34],[-24,-1410,-4,-1280,2,-802,-55],[13,-1420,30,-1290,21,-807,-35],[33,-1409,48,-1279,26,-792,-58],[13,-1398,24,-1268,16,-778,-86],[-19,-1387,-20,-1257,-8,-770,-41],[-152,-1321,-146,-1191,-87,-746,-25],[-270,-1288,-257,-1158,-195,-720,-56],[-341,-1267,-322,-1137,-222,-699,-134],[-362,-1256,-337,-1126,-236,-705,-32],[-333,-1245,-305,-1115,-220,-698,-50],[-204,-1300,-176,-1170,-119,-750,-81],[-105,-1366,-81,-1236,-31,-807,-111]],[[-70,-1461,-47,-1331,2,-888,-70],[-68,-1460,-42,-1330,6,-888,-49],[-51,-1438,-22,-1308,20,-863,-50],[-32,-1427,-1,-1297,1,-856,-9],[-13,-1406,16,-1276,13,-849,-25],[-54,-1405,-26,-1275,-3,-833,24],[-172,-1384,-138,-1254,-94,-836,-21],[-306,-1361,-270,-1231,-204,-806,-111],[-377,-1360,-350,-1230,-223,-809,-149],[-454,-1349,-422,-1219,-278,-807,-221],[-444,-1349,-413,-1219,-259,-804,-166],[-405,-1339,-372,-1209,-248,-812,-125],[-264,-1373,-226,-1243,-143,-845,-7],[-118,-1416,-90,-1286,-49,-874,-33]],[[-97,-1485,-70,-1355,-45,-890,0],[-77,-1485,-53,-1355,-37,-885,-27],[-63,-1484,-38,-1354,-41,-873,22],[-73,-1462,-43,-1332,-40,-855,22],[-86,-1451,-51,-1321,-44,-853,-10],[-62,-1429,-40,-1299,-32,-846,-21],[-64,-1430,-55,-1300,-14,-843,-61],[-200,-1385,-175,-1255,-118,-841,-41],[-291,-1385,-259,-1255,-178,-838,-110],[-314,-1385,-285,-1255,-173,-836,-163],[-285,-1375,-263,-1245,-161,-834,-71],[-272,-1375,-245,-1245,-163,-831,-98],[-181,-1396,-153,-1266,-100,-848,-166],[-96,-1419,-73,-1289,-48,-865,-19]]],"Plate72/m-spear":[[[8,-1543,6,-1403,-12,-944,39],[-5,-1556,-2,-1416,-37,-937,11],[9,-1530,10,-1390,-11,-921,9],[19,-1504,21,-1364,-7,-893,4],[30,-1504,30,-1364,-7,-887,34],[4,-1504,9,-1364,-18,-892,14],[0,-1504,0,-1364,-20,-894,-4],[-22,-1504,-22,-1364,-40,-884,-51],[-35,-1491,-36,-1351,-51,-883,-2],[-35,-1491,-39,-1351,-59,-867,-15],[-33,-1491,-37,-1351,-55,-870,-18],[-31,-1491,-34,-1351,-52,-883,14],[-18,-1531,-18,-1391,-37,-920,6],[-3,-1531,-3,-1391,-17,-924,28]],[[96,-1547,68,-1407,-6,-957,56],[66,-1547,44,-1407,-23,-953,-48],[74,-1522,47,-1382,1,-933,-87],[64,-1495,35,-1355,-12,-913,-32],[63,-1483,33,-1343,-22,-900,237],[42,-1482,24,-1342,-32,-904,219],[116,-1495,95,-1355,21,-911,3],[207,-1521,183,-1381,71,-933,10],[273,-1495,250,-1355,129,-902,88],[295,-1483,276,-1343,128,-908,112],[299,-1457,278,-1317,124,-897,139],[276,-1482,252,-1342,121,-902,207],[207,-1495,174,-1355,81,-933,-27],[142,-1548,108,-1408,43,-968,132]],[[73,-1494,50,-1354,-20,-910,168],[46,-1488,26,-1348,-63,-905,245],[32,-1480,7,-1340,-23,-877,149],[-14,-1458,-35,-1318,-83,-846,165],[0,-1440,-27,-1300,0,-836,-33],[27,-1428,4,-1288,14,-828,25],[115,-1417,96,-1277,58,-819,47],[251,-1399,233,-1259,129,-828,102],[366,-1383,348,-1243,233,-810,118],[446,-1379,424,-1239,279,-805,73],[437,-1379,416,-1239,291,-810,78],[388,-1379,366,-1239,250,-810,101],[186,-1466,170,-1326,113,-863,87],[98,-1505,76,-1365,53,-894,93]],[[53,-1490,37,-1350,12,-892,-81],[41,-1465,23,-1325,25,-868,-69],[23,-1454,3,-1314,-8,-854,-74],[2,-1452,-20,-1312,-41,-849,41],[-19,-1452,-39,-1312,-41,-848,46],[2,-1464,-13,-1324,-35,-848,57],[102,-1438,83,-1298,22,-847,60],[203,-1400,187,-1260,114,-818,110],[284,-1361,273,-1221,175,-789,124],[336,-1348,324,-1208,208,-780,100],[323,-1361,313,-1221,193,-802,135],[274,-1374,266,-1234,167,-801,97],[150,-1451,138,-1311,87,-854,90],[77,-1503,60,-1363,26,-897,-28]],[[-9,-1481,-7,-1341,-26,-887,84],[-17,-1494,-14,-1354,-38,-888,159],[-33,-1495,-28,-1355,-50,-891,140],[-26,-1481,-26,-1341,-40,-871,138],[-24,-1470,-25,-1330,-59,-868,30],[-15,-1469,-17,-1329,-31,-870,96],[-28,-1443,-21,-1303,-47,-854,130],[40,-1405,35,-1265,5,-815,165],[40,-1341,40,-1201,48,-763,93],[53,-1328,52,-1188,55,-774,46],[40,-1328,43,-1188,39,-774,59],[38,-1341,39,-1201,29,-774,109],[17,-1405,17,-1265,4,-828,154],[-17,-1481,-12,-1341,-36,-896,139]],[[-101,-1481,-72,-1341,-59,-898,-134],[-41,-1470,-25,-1330,-3,-870,-151],[-32,-1470,-15,-1330,2,-846,-191],[-10,-1459,5,-1319,48,-842,-247],[-7,-1460,9,-1320,49,-842,-162],[-35,-1459,-19,-1319,15,-822,-224],[-97,-1437,-81,-1297,-14,-821,-281],[-178,-1374,-162,-1234,-137,-769,-148],[-287,-1330,-260,-1190,-178,-750,-86],[-269,-1308,-257,-1168,-149,-747,-49],[-278,-1298,-262,-1158,-166,-740,-69],[-244,-1308,-229,-1168,-124,-737,-142],[-106,-1373,-98,-1233,-26,-774,-162],[-7,-1438,-7,-1298,57,-834,-157]],[[-109,-1514,-76,-1374,-28,-912,-81],[-81,-1513,-52,-1373,-21,-902,-31],[-38,-1491,-11,-1351,14,-879,-114],[-21,-1502,8,-1362,44,-882,-75],[-11,-1512,20,-1372,34,-878,-113],[-37,-1490,-12,-1350,13,-872,-94],[-131,-1479,-108,-1339,-48,-859,-128],[-274,-1424,-250,-1284,-148,-826,-135],[-367,-1391,-349,-1251,-198,-808,-100],[-426,-1401,-409,-1261,-236,-797,-167],[-419,-1390,-402,-1250,-228,-805,-206],[-400,-1391,-375,-1251,-226,-811,-108],[-211,-1468,-189,-1328,-93,-872,-52],[-102,-1492,-79,-1352,-18,-903,-109]],[[-93,-1559,-66,-1419,-36,-932,-49],[-61,-1559,-39,-1419,6,-920,-23],[-42,-1548,-17,-1408,11,-912,-4],[-18,-1515,8,-1375,43,-896,-19],[-4,-1514,22,-1374,57,-888,-44],[-36,-1502,-12,-1362,16,-881,-12],[-139,-1503,-111,-1363,-61,-884,-18],[-241,-1491,-216,-1351,-137,-866,-51],[-319,-1459,-299,-1319,-196,-857,-76],[-366,-1458,-347,-1318,-237,-855,-64],[-378,-1458,-354,-1318,-245,-861,-17],[-327,-1469,-305,-1329,-211,-872,-34],[-227,-1514,-196,-1374,-126,-907,-10],[-138,-1548,-106,-1408,-71,-942,-28]]],"Plate72/w-spear":[[[30,-1484,22,-1354,-12,-920,95],[-1,-1471,0,-1341,-34,-914,31],[12,-1446,13,-1316,-5,-904,76],[19,-1432,20,-1302,6,-877,53],[43,-1445,39,-1315,36,-892,69],[30,-1445,27,-1315,9,-887,48],[28,-1445,21,-1315,-2,-888,31],[-23,-1392,-22,-1262,-57,-825,64],[-37,-1418,-37,-1288,-72,-838,86],[-43,-1405,-44,-1275,-76,-848,104],[-43,-1405,-44,-1275,-86,-835,92],[-37,-1405,-37,-1275,-76,-848,84],[-28,-1419,-25,-1289,-53,-864,106],[-28,-1419,-22,-1289,-52,-868,33]],[[111,-1493,80,-1363,24,-894,42],[89,-1493,62,-1363,14,-914,-276],[111,-1480,74,-1350,76,-882,88],[109,-1453,70,-1323,44,-878,123],[86,-1453,51,-1323,-4,-873,107],[109,-1440,75,-1310,32,-867,107],[142,-1441,114,-1311,43,-877,44],[215,-1427,188,-1297,101,-842,177],[249,-1414,229,-1284,117,-853,152],[263,-1399,248,-1269,145,-836,146],[285,-1400,264,-1270,165,-848,147],[238,-1388,221,-1258,120,-848,152],[205,-1427,171,-1297,115,-865,197],[133,-1440,101,-1310,46,-881,20]],[[85,-1426,59,-1296,-1,-859,-3,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[84,-1420,54,-1290,1,-861,76,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[69,-1393,36,-1263,-21,-847,20,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[42,-1364,9,-1234,29,-831,61,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[59,-1344,18,-1214,37,-798,-32,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[106,-1334,65,-1204,43,-796,90,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[204,-1317,163,-1187,54,-776,130,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[324,-1273,285,-1143,140,-763,122,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[393,-1273,364,-1143,214,-752,162,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[482,-1275,446,-1145,291,-763,151,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[510,-1258,465,-1128,339,-753,92,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[482,-1281,432,-1151,302,-778,261,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[243,-1393,211,-1263,119,-843,236,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[178,-1408,136,-1278,73,-864,172,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]]],[[63,-1428,44,-1298,7,-818,-37],[52,-1404,33,-1274,-3,-804,-8],[11,-1403,-6,-1273,-36,-806,-33],[2,-1390,-19,-1260,-47,-809,16],[-7,-1389,-28,-1259,-46,-807,79],[11,-1402,-6,-1272,-31,-807,56],[76,-1390,63,-1260,23,-818,63],[192,-1324,177,-1194,101,-752,27],[263,-1286,253,-1156,153,-741,132],[311,-1284,302,-1154,192,-718,135],[331,-1260,315,-1130,195,-715,107],[248,-1273,243,-1143,141,-728,98],[163,-1352,146,-1222,75,-806,87],[96,-1402,74,-1272,41,-847,-54]],[[1,-1416,1,-1286,-3,-845,37],[8,-1441,5,-1311,1,-858,105],[-3,-1429,-6,-1299,-21,-852,177],[-12,-1416,-15,-1286,-28,-845,141],[-16,-1415,-19,-1285,-22,-837,37],[-1,-1415,-6,-1285,-10,-830,116],[1,-1402,0,-1272,3,-832,151],[40,-1312,35,-1182,28,-766,131],[34,-1285,35,-1155,33,-731,110],[49,-1271,49,-1141,54,-728,12],[69,-1259,63,-1129,76,-734,-12],[32,-1272,34,-1142,48,-744,36],[23,-1299,22,-1169,14,-765,102],[14,-1350,12,-1220,15,-804,43]],[[-54,-1392,-37,-1262,-17,-817,-134],[-54,-1393,-35,-1263,-10,-809,-124],[2,-1394,10,-1264,12,-827,53],[-5,-1405,8,-1275,3,-822,-27],[38,-1403,42,-1273,61,-811,-127],[-4,-1361,4,-1231,7,-787,-5],[-80,-1361,-67,-1231,-27,-776,-190],[-158,-1305,-145,-1175,-63,-743,-77],[-198,-1261,-191,-1131,-104,-734,-9],[-241,-1240,-232,-1110,-106,-697,-43],[-225,-1239,-219,-1109,-114,-702,8],[-202,-1239,-194,-1109,-95,-703,-8],[-105,-1316,-97,-1186,-70,-761,-20],[-71,-1371,-54,-1241,-35,-798,-58]],[[-123,-1458,-88,-1328,-57,-883,47],[-92,-1446,-61,-1316,-31,-870,16],[-107,-1413,-64,-1283,-62,-847,114],[-73,-1423,-32,-1293,-53,-843,-93],[-47,-1413,-9,-1283,-20,-834,41],[-109,-1413,-67,-1283,-76,-843,44],[-172,-1389,-139,-1259,-139,-837,65],[-292,-1356,-261,-1226,-156,-799,5],[-358,-1322,-338,-1192,-201,-794,-112],[-440,-1300,-415,-1170,-256,-775,-61],[-448,-1322,-419,-1192,-255,-791,-142],[-395,-1311,-367,-1181,-207,-799,-30],[-240,-1379,-209,-1249,-137,-847,24],[-126,-1434,-97,-1304,-56,-887,-12]],[[-67,-1486,-47,-1356,0,-911,-37],[-69,-1507,-45,-1377,20,-927,-46],[-58,-1462,-29,-1332,29,-900,-86],[-25,-1450,1,-1320,21,-877,-8],[-6,-1450,18,-1320,31,-872,-27],[-23,-1416,-3,-1286,32,-846,-26],[-100,-1405,-81,-1275,-41,-837,-41],[-221,-1405,-198,-1275,-98,-815,2],[-324,-1382,-299,-1252,-185,-802,-85],[-364,-1372,-341,-1242,-205,-805,-113],[-360,-1371,-337,-1241,-195,-807,-89],[-308,-1383,-288,-1253,-167,-812,-56],[-209,-1416,-181,-1286,-104,-855,-80],[-154,-1439,-118,-1309,-63,-878,-32]]],"Plate72/m-polecut":[[[-5,-1550,-3,-1410,-15,-924,10],[2,-1551,3,-1411,-18,-914,5],[22,-1526,20,-1386,18,-900,-12],[24,-1513,24,-1373,5,-880,32],[7,-1512,12,-1372,-16,-878,45],[9,-1500,12,-1360,-5,-878,33],[-2,-1500,-1,-1360,-4,-875,-2],[-6,-1487,-10,-1347,-21,-863,25],[-32,-1486,-34,-1346,-41,-857,-9],[-32,-1475,-37,-1335,-46,-855,-2],[-22,-1474,-28,-1334,-38,-849,-35],[-40,-1486,-41,-1346,-52,-857,10],[-4,-1501,-8,-1361,-16,-879,-2],[2,-1525,1,-1385,0,-907,4]],[[86,-1552,61,-1412,-7,-953,138],[71,-1552,48,-1412,-31,-948,108],[70,-1551,43,-1411,-16,-943,156],[58,-1512,31,-1372,-25,-914,103],[40,-1525,16,-1385,-14,-920,110],[56,-1512,33,-1372,-16,-913,70],[88,-1512,68,-1372,1,-917,97],[183,-1487,154,-1347,50,-898,210],[228,-1488,201,-1348,74,-893,177],[245,-1487,221,-1347,86,-888,109],[243,-1488,218,-1348,87,-887,180],[228,-1488,202,-1348,77,-898,148],[142,-1514,118,-1374,27,-921,69],[97,-1513,72,-1373,-3,-937,12]],[[64,-1501,43,-1361,0,-893,136],[51,-1489,29,-1349,-1,-890,106],[12,-1487,-8,-1347,11,-885,17],[-10,-1468,-32,-1328,-19,-870,-51],[-17,-1455,-40,-1315,-26,-848,2,[[80,-1505,105,-1543,130,-1562,174,-1562,218,-1530,218,-1455,193,-1399,186,-1268,130,-1262,124,-1418,86,-1450]]],[7,-1460,-12,-1320,-1,-851,-4,[[76,-1507,101,-1545,139,-1570,176,-1564,214,-1539,220,-1482,207,-1414,201,-1270,157,-1251,126,-1401,88,-1457]]],[85,-1449,67,-1309,45,-846,10],[184,-1418,167,-1278,122,-827,88],[282,-1394,264,-1254,169,-814,53],[318,-1388,304,-1248,203,-809,53],[327,-1395,309,-1255,223,-804,63],[290,-1412,271,-1272,174,-833,71],[165,-1458,145,-1318,61,-866,102],[98,-1494,74,-1354,55,-877,7]],[[61,-1529,42,-1389,7,-921,2],[51,-1518,31,-1378,29,-916,34],[25,-1493,4,-1353,-20,-892,71],[12,-1491,-13,-1351,-24,-883,73],[15,-1479,-14,-1339,-18,-873,34],[27,-1479,4,-1339,-8,-874,32],[85,-1478,65,-1338,38,-860,85],[185,-1415,163,-1275,105,-840,76],[259,-1379,238,-1239,159,-808,101],[288,-1377,271,-1237,204,-799,75],[301,-1377,279,-1237,213,-792,84],[263,-1403,243,-1263,196,-807,-31],[157,-1466,137,-1326,107,-878,-54],[107,-1480,81,-1340,55,-894,33]],[[-7,-1502,-5,-1362,-14,-911,168],[2,-1504,0,-1364,-2,-915,58],[-15,-1491,-15,-1351,-17,-909,16],[-32,-1478,-31,-1338,-57,-899,-34],[-28,-1477,-28,-1337,-51,-893,18],[-21,-1466,-21,-1326,-32,-878,-19],[-2,-1452,-2,-1312,-4,-867,-24],[31,-1401,28,-1261,27,-827,13],[36,-1376,37,-1236,49,-813,-8],[59,-1351,56,-1211,57,-784,55],[42,-1351,44,-1211,5,-792,217],[33,-1376,35,-1236,16,-802,112],[23,-1452,22,-1312,21,-860,158],[10,-1465,9,-1325,3,-879,248]],[[-115,-1516,-83,-1376,-66,-902,-92],[-98,-1518,-68,-1378,-67,-912,-44],[6,-1473,13,-1333,34,-877,-25],[-44,-1483,-21,-1343,-18,-883,11],[-43,-1462,-18,-1322,-1,-862,-114],[-43,-1439,-24,-1299,-13,-863,-26],[-88,-1438,-69,-1298,-33,-855,-86],[-132,-1394,-117,-1254,-70,-804,-53],[-190,-1371,-173,-1231,-101,-774,-67],[-228,-1337,-208,-1197,-137,-760,-86],[-226,-1327,-206,-1187,-120,-745,-164],[-209,-1349,-187,-1209,-54,-789,25],[-127,-1416,-107,-1276,-4,-827,-274],[-73,-1505,-54,-1365,-24,-912,-197]],[[-92,-1538,-64,-1398,-10,-920,-138],[-77,-1526,-49,-1386,10,-912,-141],[-35,-1514,-9,-1374,42,-901,-158],[-24,-1481,6,-1341,51,-877,-119],[0,-1521,27,-1381,61,-881,-110],[-72,-1509,-36,-1369,32,-881,-121],[-178,-1456,-136,-1316,-20,-859,-140],[-241,-1467,-210,-1327,-95,-855,-149],[-312,-1412,-286,-1272,-146,-815,-229],[-342,-1410,-322,-1270,-159,-815,-247],[-343,-1410,-321,-1270,-179,-823,-133],[-308,-1423,-285,-1283,-162,-836,-147],[-197,-1469,-170,-1329,-75,-881,-194],[-130,-1515,-98,-1375,-19,-928,-147]],[[-88,-1559,-62,-1419,-22,-938,0],[-64,-1548,-41,-1408,-9,-935,-21],[-66,-1535,-35,-1395,-7,-924,-10],[-22,-1513,5,-1373,22,-902,-16],[27,-1503,45,-1363,52,-895,-34],[-49,-1513,-20,-1373,11,-904,-38],[-76,-1513,-58,-1373,-30,-898,-13],[-209,-1478,-181,-1338,-109,-867,-74],[-292,-1478,-263,-1338,-178,-861,-45],[-320,-1455,-295,-1315,-171,-848,-203],[-306,-1455,-283,-1315,-166,-857,-136],[-273,-1467,-251,-1327,-133,-858,-141],[-205,-1513,-173,-1373,-111,-901,-57],[-123,-1548,-93,-1408,-44,-930,-42]]],"Plate72/w-polecut":[[[8,-1475,6,-1345,-8,-923,121],[4,-1475,4,-1345,-8,-919,-25],[17,-1449,16,-1319,9,-902,-45],[24,-1436,24,-1306,27,-867,149],[19,-1423,22,-1293,36,-863,-52],[26,-1435,24,-1305,18,-781,-183],[15,-1435,12,-1305,5,-862,41],[-14,-1422,-15,-1292,-27,-850,49],[-40,-1422,-39,-1292,-64,-850,3],[-36,-1422,-39,-1292,-48,-850,-24],[-54,-1409,-52,-1279,-65,-852,41],[-40,-1422,-40,-1292,-52,-871,113],[-36,-1448,-31,-1318,-39,-877,20],[-10,-1462,-8,-1332,-17,-895,-22]],[[92,-1488,65,-1358,30,-934,-98],[82,-1475,57,-1345,38,-940,-75],[65,-1461,40,-1331,74,-949,-247],[69,-1460,40,-1330,5,-892,-50],[43,-1447,19,-1317,-14,-899,-60],[62,-1448,38,-1318,10,-892,-45],[114,-1460,87,-1330,50,-895,-56],[159,-1420,135,-1290,86,-874,-118],[190,-1420,171,-1290,110,-862,-29],[219,-1407,199,-1277,127,-851,-53],[244,-1393,217,-1263,138,-856,-133],[210,-1408,186,-1278,114,-863,-55],[172,-1447,140,-1317,92,-913,-11],[105,-1460,79,-1330,51,-939,-62]],[[87,-1414,61,-1284,-32,-860,240,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[65,-1411,41,-1281,-50,-853,222,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[32,-1398,8,-1268,5,-842,36,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[35,-1389,3,-1259,9,-830,65,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[11,-1376,-18,-1246,-15,-801,88,[[129,-1430,147,-1461,184,-1467,227,-1455,252,-1430,258,-1362,363,-1208,345,-1115,215,-1128,190,-1288,178,-1331,135,-1356]],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[42,-1364,14,-1234,-14,-802,94,[[104,-1430,135,-1461,190,-1467,221,-1448,240,-1418,240,-1356,320,-1208,301,-1121,184,-1165,172,-1288,147,-1331,110,-1356]],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[100,-1352,78,-1222,42,-801,169,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[212,-1333,186,-1203,89,-782,175,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[274,-1327,255,-1197,128,-774,161,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[289,-1321,278,-1191,133,-780,156,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[304,-1309,287,-1179,150,-777,165,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[285,-1315,264,-1185,143,-779,199,[],[-370,-56,99,-93,210,56,154,185,25,191,-99,278,-154,401,-191,500,-364,524,-401,463]],[164,-1404,143,-1274,43,-849,100,[],[-359,-54,96,-90,204,54,150,180,24,186,-96,269,-150,389,-186,485,-353,509,-389,449]],[119,-1432,90,-1302,25,-873,111,[],[-366,-55,98,-92,208,55,153,183,24,189,-98,275,-153,397,-189,495,-360,519,-397,458]]],[[61,-1428,42,-1298,-5,-854,-62],[53,-1428,33,-1298,-7,-862,41],[33,-1415,11,-1285,-18,-839,-49],[25,-1415,-2,-1285,-31,-833,8],[-1,-1389,-24,-1259,-51,-833,33],[3,-1390,-13,-1260,-46,-821,71],[55,-1391,43,-1261,-17,-824,22],[147,-1338,133,-1208,56,-784,51],[233,-1313,216,-1183,132,-772,85],[267,-1299,251,-1169,142,-761,127],[246,-1287,235,-1157,114,-754,168],[216,-1300,204,-1170,113,-743,-45],[130,-1376,115,-1246,43,-829,22],[61,-1428,47,-1298,0,-875,88]],[[-18,-1398,-14,-1268,-16,-844,-44],[-10,-1400,-9,-1270,-13,-871,-73],[-14,-1399,-15,-1269,-23,-864,0],[-23,-1411,-23,-1281,-21,-867,-58],[-19,-1387,-21,-1257,-18,-870,-80],[-23,-1373,-22,-1243,-20,-836,-126],[-18,-1374,-14,-1244,-15,-817,-4],[34,-1361,30,-1231,25,-813,-10],[51,-1323,48,-1193,41,-773,-25],[58,-1308,55,-1178,52,-766,-29],[39,-1310,41,-1180,47,-765,-9],[32,-1347,34,-1217,50,-799,-8],[26,-1398,24,-1268,17,-824,55],[11,-1425,9,-1295,15,-854,86]],[[-43,-1391,-29,-1261,-19,-825,-110],[-30,-1391,-17,-1261,-9,-810,-69],[-13,-1402,-1,-1272,23,-822,-81],[-12,-1380,3,-1250,17,-799,-96],[-12,-1381,4,-1251,8,-803,-51],[-17,-1369,-4,-1239,-2,-780,-109],[-68,-1359,-54,-1229,-32,-778,-103],[-93,-1315,-86,-1185,-33,-768,-99],[-142,-1291,-135,-1161,-54,-735,-132],[-177,-1280,-168,-1150,-87,-729,-145],[-160,-1280,-154,-1150,-77,-727,-169],[-162,-1280,-151,-1150,-88,-734,15],[-80,-1325,-71,-1195,10,-779,-281],[-50,-1390,-38,-1260,-11,-830,-211]],[[-71,-1431,-48,-1301,1,-858,-70],[-90,-1442,-59,-1312,-17,-857,-14],[-73,-1421,-39,-1291,-9,-849,-58],[-34,-1420,-3,-1290,13,-842,-14],[-62,-1407,-21,-1277,10,-821,11],[-53,-1404,-23,-1274,-1,-816,-39],[-135,-1414,-104,-1284,-50,-810,-45],[-197,-1364,-175,-1234,-78,-802,15],[-273,-1342,-254,-1212,-141,-778,-38],[-342,-1319,-318,-1189,-169,-766,-102],[-326,-1331,-304,-1201,-181,-778,-26],[-310,-1319,-283,-1189,-191,-767,-39],[-206,-1376,-175,-1246,-100,-813,29],[-124,-1431,-94,-1301,-33,-861,-93]],[[-91,-1440,-65,-1310,-12,-848,-37],[-80,-1472,-54,-1342,-2,-866,-8],[-46,-1439,-21,-1309,9,-850,-11],[-20,-1428,5,-1298,29,-828,24],[52,-1438,63,-1308,50,-825,17],[7,-1416,21,-1286,28,-823,15],[-97,-1467,-74,-1337,20,-823,-41],[-181,-1405,-158,-1275,-66,-801,-12],[-227,-1383,-211,-1253,-109,-801,-48],[-298,-1371,-275,-1241,-158,-785,-68],[-282,-1384,-262,-1254,-144,-802,-52],[-247,-1395,-228,-1265,-102,-808,-27],[-179,-1428,-152,-1298,-76,-849,-43],[-121,-1450,-92,-1320,-33,-876,-43]]],"Plate72/m-bow":[[[-6,-1557,-5,-1417,-17,-927,-49],[-9,-1546,-6,-1406,-16,-913,-22],[2,-1544,2,-1404,-20,-912,-3],[-13,-1544,-9,-1404,-27,-909,12],[-17,-1533,-13,-1393,-21,-907,36],[-26,-1531,-20,-1391,-36,-906,45],[-15,-1531,-13,-1391,-31,-903,37],[-26,-1544,-23,-1404,-48,-914,79],[-26,-1542,-24,-1402,-47,-911,52],[-26,-1544,-24,-1404,-40,-912,84],[-34,-1544,-31,-1404,-52,-919,60],[-28,-1533,-25,-1393,-38,-916,116],[-20,-1544,-16,-1404,-28,-914,34],[-15,-1544,-11,-1404,-20,-915,19]],[[99,-1555,71,-1415,17,-938,83],[115,-1555,83,-1415,25,-944,18],[108,-1543,78,-1403,6,-938,82],[91,-1544,65,-1404,-7,-933,102],[76,-1544,54,-1404,-14,-933,115],[74,-1555,51,-1415,-13,-937,46],[91,-1555,64,-1415,4,-946,108],[80,-1555,55,-1415,-17,-944,116],[80,-1555,55,-1415,-21,-943,81],[76,-1555,52,-1415,-13,-940,125],[89,-1555,61,-1415,-22,-945,138],[87,-1556,60,-1416,-7,-943,81],[75,-1557,52,-1417,-19,-943,104],[98,-1555,70,-1415,23,-958,-8]],[[57,-1519,38,-1379,22,-912,48],[44,-1519,27,-1379,26,-910,46],[42,-1519,26,-1379,42,-907,50],[37,-1519,22,-1379,38,-902,95],[33,-1510,19,-1370,16,-902,77,[[40,-1327,65,-1371,115,-1383,159,-1364,159,-1308,84,-1239,-61,-1226]]],[14,-1514,5,-1374,1,-900,67,[[-201,-1418,-108,-1386,-26,-1399,24,-1430,68,-1424,99,-1386,86,-1324,24,-1306,-39,-1330,-208,-1293]]],[25,-1513,14,-1373,12,-901,16,[[-202,-1428,-77,-1409,-14,-1416,10,-1428,61,-1409,85,-1384,85,-1341,48,-1309,-14,-1309,-58,-1328,-221,-1297]]],[40,-1514,27,-1374,0,-904,50,[[-197,-1449,-78,-1424,-16,-1443,28,-1437,60,-1399,54,-1343,16,-1330,-47,-1337,-184,-1311]]],[25,-1495,16,-1355,-15,-896,40,[[-220,-1437,-113,-1412,-64,-1431,-7,-1431,37,-1393,37,-1343,5,-1318,-70,-1325,-226,-1312]]],[15,-1498,9,-1358,-23,-897,67,[[-229,-1435,-122,-1409,-73,-1428,-29,-1422,21,-1391,28,-1341,-4,-1316,-79,-1322,-235,-1310]]],[26,-1492,17,-1352,-15,-896,60,[[-214,-1392,-133,-1386,-83,-1411,-39,-1398,10,-1373,17,-1336,-14,-1298,-89,-1292,-152,-1304,-214,-1298]]],[42,-1489,28,-1349,8,-891,65,[[-199,-1348,-112,-1348,-24,-1348,19,-1336,51,-1304,45,-1241,-174,-1204]]],[26,-1506,15,-1366,-2,-898,58],[37,-1505,23,-1365,33,-918,40]],[[57,-1529,39,-1389,1,-887,-39],[39,-1518,25,-1378,8,-900,-46],[31,-1517,19,-1377,-8,-898,-15],[19,-1517,10,-1377,-15,-899,52],[40,-1517,26,-1377,-22,-898,71],[59,-1516,41,-1376,-7,-895,55],[59,-1516,42,-1376,-8,-895,64],[61,-1506,46,-1366,-1,-908,37],[71,-1505,55,-1365,2,-905,41],[65,-1505,51,-1365,7,-907,42],[55,-1505,43,-1365,3,-909,40],[57,-1505,43,-1365,7,-904,33],[52,-1516,37,-1376,8,-909,55],[40,-1518,27,-1378,22,-915,-166]],[[-9,-1516,-7,-1376,5,-920,-59],[-25,-1515,-19,-1375,-30,-909,5],[-18,-1503,-14,-1363,-29,-910,52],[-27,-1514,-21,-1374,-9,-919,-88],[-16,-1514,-13,-1374,-19,-910,-32],[-21,-1527,-15,-1387,-20,-922,-17],[-17,-1514,-11,-1374,-30,-907,2],[-4,-1514,0,-1374,-21,-904,-80],[-21,-1514,-11,-1374,-32,-905,-68],[-8,-1514,-1,-1374,-28,-902,-46],[-14,-1514,-5,-1374,-23,-909,-79],[-12,-1527,-5,-1387,-29,-920,-64],[-10,-1514,-6,-1374,-25,-911,43],[-37,-1514,-28,-1374,-54,-916,93]],[[-107,-1498,-77,-1358,-67,-993,207],[-118,-1507,-85,-1367,-45,-863,-204],[-113,-1541,-81,-1401,-40,-911,-109],[-115,-1497,-83,-1357,-55,-879,-92],[-122,-1507,-87,-1367,-47,-882,-18],[-75,-1519,-52,-1379,-34,-906,-27],[-76,-1497,-53,-1357,-19,-885,-50],[-91,-1497,-64,-1357,-39,-875,-69],[-91,-1497,-63,-1357,-49,-881,-43],[-88,-1496,-61,-1356,-45,-876,-6],[-53,-1496,-35,-1356,-20,-884,-54],[-84,-1497,-58,-1357,-32,-878,-42],[-100,-1496,-71,-1356,-57,-876,-86],[-95,-1508,-67,-1368,-23,-868,-181]],[[-95,-1533,-66,-1393,-28,-894,-23],[-101,-1533,-70,-1393,-31,-891,-18],[-110,-1533,-77,-1393,-27,-898,-62],[-108,-1533,-75,-1393,-24,-883,-93],[-95,-1523,-65,-1383,-13,-875,-51],[-68,-1533,-46,-1393,0,-873,-47],[-88,-1533,-62,-1393,-17,-870,-50],[-90,-1500,-64,-1360,-36,-871,-89],[-95,-1500,-68,-1360,-25,-874,-67],[-97,-1500,-70,-1360,-31,-870,-49],[-86,-1500,-62,-1360,-12,-879,-76],[-89,-1512,-64,-1372,-20,-884,-74],[-93,-1501,-65,-1361,3,-896,-109],[-102,-1513,-72,-1373,-16,-902,-167]],[[-92,-1563,-65,-1423,-43,-915,6],[-96,-1552,-68,-1412,-21,-913,6],[-90,-1552,-63,-1412,-25,-914,-6],[-83,-1552,-57,-1412,-10,-910,2],[-94,-1552,-66,-1412,-35,-910,18],[-86,-1542,-62,-1402,-23,-905,-20],[-116,-1540,-85,-1400,-32,-908,-6],[-109,-1529,-82,-1389,-32,-881,-8],[-109,-1541,-83,-1401,-24,-896,-23],[-118,-1529,-91,-1389,-44,-886,2],[-113,-1540,-87,-1400,-35,-895,3],[-128,-1540,-96,-1400,-45,-900,2],[-114,-1541,-84,-1401,-44,-901,-20],[-110,-1530,-80,-1390,-54,-899,-31]]],"Plate72/w-bow":[[[7,-1491,6,-1361,-4,-935,-63],[-12,-1491,-9,-1361,-14,-926,-21],[-1,-1491,0,-1361,-18,-926,-6],[-5,-1491,-3,-1361,-10,-924,-3],[-17,-1479,-12,-1349,-20,-912,20],[-23,-1492,-18,-1362,-23,-925,25],[-17,-1491,-14,-1361,-12,-922,22],[-10,-1478,-11,-1348,-9,-903,-15],[-10,-1466,-12,-1336,-10,-906,0],[-6,-1465,-9,-1335,-14,-898,-9],[-15,-1466,-16,-1336,-20,-902,-2],[-19,-1465,-18,-1335,-18,-896,-13],[-26,-1478,-21,-1348,-27,-904,-3],[-12,-1465,-10,-1335,-1,-911,-48]],[[77,-1471,54,-1341,64,-913,-33],[63,-1471,44,-1341,55,-918,-81],[69,-1471,49,-1341,53,-920,-149],[72,-1472,51,-1342,17,-900,97],[74,-1470,52,-1340,19,-897,30],[60,-1470,41,-1340,1,-899,67],[45,-1471,30,-1341,-10,-893,49],[54,-1484,36,-1354,-12,-909,29],[55,-1483,37,-1353,-7,-908,47],[63,-1483,42,-1353,-18,-909,83],[74,-1484,50,-1354,2,-905,7],[54,-1484,36,-1354,1,-911,81],[76,-1483,53,-1353,25,-911,93],[56,-1484,39,-1354,59,-929,-56]],[[59,-1420,39,-1290,-2,-851,85,[],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[33,-1417,20,-1287,-8,-844,147,[],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[55,-1410,36,-1280,8,-850,72,[],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[65,-1414,43,-1284,3,-847,124,[[139,-1192,164,-1223,201,-1217,225,-1173,207,-1087,114,-1074]],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[60,-1389,40,-1259,-21,-849,136,[[37,-1087,111,-1179,117,-1210,167,-1223,204,-1192,198,-1136,123,-1031,-19,-1000]],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[31,-1380,18,-1250,-20,-832,62,[[-210,-1186,-167,-1229,-68,-1254,-19,-1272,31,-1260,55,-1229,37,-1186,-43,-1161,-173,-1081,-297,-1081]],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[42,-1380,27,-1250,-18,-840,70,[[-266,-1285,-235,-1328,-173,-1315,-68,-1309,-19,-1322,25,-1315,49,-1272,25,-1223,-93,-1223,-260,-1173]],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[37,-1386,25,-1256,-13,-837,98,[[-291,-1297,-247,-1346,-192,-1346,-130,-1315,-31,-1315,18,-1328,55,-1309,55,-1260,31,-1229,-31,-1235,-142,-1235,-254,-1173]],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[64,-1410,45,-1280,-10,-851,65,[[-331,-1334,-269,-1371,-232,-1371,-139,-1340,-28,-1346,3,-1353,40,-1322,40,-1278,9,-1254,-71,-1260,-251,-1241,-306,-1186]],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[60,-1404,43,-1274,-25,-843,83,[[-334,-1322,-266,-1365,-210,-1353,-111,-1334,6,-1322,43,-1297,49,-1247,6,-1223,-43,-1229,-161,-1254,-322,-1173]],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[33,-1410,23,-1280,-26,-844,24,[[-368,-1303,-294,-1340,-226,-1322,-90,-1315,-47,-1334,3,-1315,9,-1272,-9,-1235,-84,-1223,-244,-1229,-356,-1186]],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[44,-1410,30,-1280,-30,-849,87,[[-353,-1278,-291,-1272,-118,-1272,-50,-1297,0,-1285,25,-1247,6,-1210,-81,-1186,-272,-1167,-346,-1124]],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[77,-1401,54,-1271,-7,-856,90,[],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]],[59,-1404,39,-1274,-20,-860,105,[],[-371,-56,99,-93,210,56,155,185,25,192,-99,278,-155,402,-192,501,-365,525,-402,464]]],[[40,-1461,27,-1331,1,-876,104],[47,-1461,31,-1331,19,-877,61],[42,-1448,27,-1318,1,-873,83],[40,-1435,25,-1305,0,-861,131],[53,-1435,36,-1305,8,-859,45],[57,-1423,40,-1293,12,-856,59],[55,-1422,40,-1292,9,-853,53],[68,-1448,51,-1318,14,-871,93],[66,-1435,50,-1305,18,-866,58],[55,-1436,43,-1306,8,-862,55],[55,-1434,43,-1304,16,-862,50],[55,-1423,42,-1293,12,-860,64],[46,-1447,33,-1317,3,-866,74],[40,-1448,27,-1318,-3,-878,66]],[[-10,-1423,-7,-1293,-19,-849,-32],[-14,-1436,-11,-1306,-19,-865,55],[-19,-1425,-15,-1295,-17,-874,-15],[-10,-1436,-9,-1306,-5,-865,-102],[-27,-1436,-20,-1306,-18,-865,-81],[1,-1423,1,-1293,3,-857,-104],[-10,-1423,-5,-1293,-14,-869,-79],[-14,-1437,-7,-1307,-2,-886,-71],[-7,-1437,-1,-1307,2,-889,-125],[1,-1436,6,-1306,3,-883,-54],[12,-1436,14,-1306,3,-889,-102],[-1,-1436,3,-1306,6,-879,-127],[-12,-1437,-8,-1307,-14,-877,-55],[-23,-1449,-17,-1319,-25,-872,20]],[[-48,-1427,-33,-1297,-23,-789,-4],[-59,-1426,-41,-1296,-12,-839,-35],[-57,-1427,-40,-1297,-6,-823,-170],[-57,-1416,-39,-1286,-9,-825,-117],[-86,-1427,-61,-1297,-14,-829,-101],[-36,-1415,-23,-1285,-1,-822,-80],[-56,-1415,-37,-1285,-12,-826,-91],[-30,-1404,-18,-1274,27,-820,-130],[-43,-1404,-27,-1274,15,-817,-138],[-42,-1404,-27,-1274,17,-818,-100],[-19,-1394,-9,-1264,41,-820,-84],[-26,-1394,-15,-1264,21,-819,-132],[-69,-1393,-48,-1263,-27,-815,-43],[-65,-1404,-45,-1274,7,-813,-281]],[[-84,-1433,-58,-1303,-61,-847,-7],[-87,-1434,-61,-1304,-13,-847,66],[-67,-1433,-45,-1303,-15,-844,16],[-89,-1422,-61,-1292,1,-838,1],[-93,-1433,-64,-1303,-12,-848,-53],[-95,-1433,-66,-1303,-17,-845,-35],[-95,-1433,-67,-1303,-7,-840,-36],[-102,-1432,-73,-1302,-18,-848,39],[-99,-1432,-71,-1302,-4,-845,-9],[-106,-1432,-77,-1302,-3,-848,0],[-130,-1411,-95,-1281,-34,-837,21],[-99,-1421,-71,-1291,-3,-839,2],[-95,-1432,-67,-1302,-34,-853,15],[-97,-1421,-68,-1291,-41,-851,123]],[[-71,-1455,-50,-1325,-2,-852,-53],[-84,-1466,-59,-1336,-14,-863,-42],[-84,-1466,-59,-1336,-22,-860,-36],[-64,-1466,-43,-1336,6,-863,-31],[-80,-1456,-56,-1326,-6,-859,-49],[-99,-1456,-71,-1326,-9,-860,-28],[-70,-1456,-51,-1326,6,-854,-35],[-108,-1456,-81,-1326,-31,-848,-24],[-115,-1455,-88,-1325,-40,-847,-27],[-121,-1445,-93,-1315,-43,-846,-21],[-114,-1455,-87,-1325,-39,-848,-17],[-147,-1445,-111,-1315,-68,-850,-20],[-125,-1445,-92,-1315,-46,-851,-30],[-88,-1455,-63,-1325,-17,-866,-55]]],"Plate72/m-crossbow":[[[8,-1538,6,-1398,-13,-920,41],[2,-1562,2,-1422,-28,-932,35],[12,-1563,10,-1423,-4,-947,33],[10,-1551,9,-1411,-5,-930,46],[10,-1550,8,-1410,-18,-933,67],[10,-1550,7,-1410,-14,-934,57],[8,-1550,4,-1410,-30,-937,40],[15,-1524,7,-1384,-10,-901,23],[-1,-1524,-5,-1384,-21,-905,-1],[0,-1537,-5,-1397,-17,-917,40],[2,-1536,-4,-1396,-9,-919,-3],[2,-1537,-2,-1397,-8,-928,49],[-5,-1524,-5,-1384,-24,-908,32],[10,-1537,7,-1397,-5,-925,9]],[[110,-1562,79,-1422,25,-959,-31],[115,-1562,83,-1422,29,-967,-50],[119,-1561,87,-1421,12,-956,-32],[100,-1561,73,-1421,13,-957,-31],[104,-1561,78,-1421,4,-961,16],[113,-1561,85,-1421,6,-952,-38],[104,-1561,79,-1421,7,-947,-11],[123,-1523,94,-1383,39,-930,45],[117,-1535,89,-1395,16,-935,83],[117,-1535,89,-1395,13,-936,74],[122,-1535,93,-1395,29,-936,56],[122,-1522,92,-1382,13,-926,98],[115,-1535,85,-1395,25,-938,-60],[115,-1537,83,-1397,38,-947,-11]],[[27,-1486,15,-1346,1,-904,102],[21,-1493,11,-1353,7,-906,92],[25,-1487,15,-1347,8,-898,12],[25,-1493,15,-1353,13,-894,33],[29,-1485,21,-1345,-3,-893,-5],[27,-1486,22,-1346,10,-891,80],[28,-1488,24,-1348,7,-892,60],[30,-1488,28,-1348,5,-891,17,[[39,-1295,70,-1339,120,-1352,164,-1333,177,-1258,33,-1221]]],[33,-1482,32,-1342,8,-885,6,[[-7,-1309,18,-1347,50,-1359,100,-1353,125,-1322,119,-1247,-7,-1228]]],[34,-1482,33,-1342,20,-892,44,[[-7,-1309,18,-1353,50,-1365,100,-1353,131,-1328,119,-1247,-7,-1228]]],[37,-1483,35,-1343,10,-891,64,[[33,-1330,64,-1367,102,-1361,152,-1330,145,-1262,14,-1230]]],[37,-1482,33,-1342,32,-894,57,[[4,-1352,29,-1384,67,-1390,117,-1365,129,-1315,117,-1253,-2,-1228]]],[37,-1483,27,-1343,24,-902,31,[[67,-1275,92,-1318,142,-1324,186,-1293,174,-1243,55,-1231]]],[39,-1482,25,-1342,15,-903,46]],[[42,-1511,28,-1371,11,-918,-42],[38,-1512,25,-1372,-4,-915,-34],[45,-1511,30,-1371,12,-916,-24],[41,-1499,27,-1359,19,-900,-18],[57,-1498,42,-1358,40,-899,-32],[51,-1498,40,-1358,1,-897,-4],[64,-1498,52,-1358,-1,-898,16],[72,-1498,61,-1358,19,-899,40],[87,-1510,74,-1370,30,-910,18],[104,-1510,87,-1370,45,-909,25],[102,-1510,85,-1370,35,-901,52],[81,-1510,67,-1370,50,-906,-13],[83,-1511,63,-1371,50,-914,15],[85,-1524,61,-1384,42,-929,34]],[[-11,-1505,-8,-1365,-28,-905,121],[-7,-1492,-6,-1352,-15,-894,26],[-7,-1505,-6,-1365,13,-906,-66],[-24,-1492,-19,-1352,7,-890,-61],[-7,-1492,-6,-1352,-12,-894,-7],[-11,-1492,-8,-1352,-6,-892,-38],[10,-1480,9,-1340,32,-900,-18],[14,-1480,14,-1340,9,-907,-8],[18,-1480,18,-1340,35,-895,-57],[23,-1480,22,-1340,20,-901,4],[6,-1480,10,-1340,4,-893,-1],[-10,-1480,-4,-1340,3,-897,-52],[16,-1481,13,-1341,15,-903,-49],[-3,-1481,-2,-1341,13,-904,-20]],[[-104,-1503,-74,-1363,-79,-893,2],[-93,-1493,-66,-1353,-65,-880,-42],[-94,-1504,-68,-1364,-79,-890,1],[-109,-1493,-80,-1353,-70,-877,-7],[-103,-1482,-77,-1342,-70,-871,-19],[-102,-1482,-77,-1342,-78,-874,1],[-84,-1481,-64,-1341,-60,-873,-9],[-12,-1449,-10,-1309,5,-861,48],[-82,-1449,-63,-1309,-64,-848,31],[-91,-1460,-70,-1320,-75,-859,16],[-96,-1448,-74,-1308,-72,-846,49],[-95,-1459,-72,-1319,-67,-856,-2],[-91,-1449,-67,-1309,-65,-844,-44],[-76,-1461,-54,-1321,-56,-860,-66]],[[-88,-1529,-61,-1389,-2,-890,-79],[-77,-1518,-53,-1378,0,-885,-115],[-66,-1518,-45,-1378,1,-882,-118],[-77,-1518,-55,-1378,-9,-884,-118],[-77,-1519,-57,-1379,-3,-886,-109],[-84,-1509,-64,-1369,-3,-877,-102],[-77,-1518,-61,-1378,-4,-883,-113],[-121,-1496,-97,-1356,-24,-871,-102],[-116,-1485,-94,-1345,-17,-859,-116],[-107,-1485,-88,-1345,-17,-861,-109],[-110,-1486,-90,-1346,-18,-865,-82],[-107,-1485,-85,-1345,-26,-863,-84],[-85,-1485,-63,-1345,-16,-853,-76],[-90,-1497,-64,-1357,-11,-874,-73]],[[-85,-1563,-61,-1423,-11,-916,-13],[-90,-1563,-63,-1423,-33,-927,22],[-78,-1563,-55,-1423,-17,-928,-4],[-91,-1564,-65,-1424,-20,-924,17],[-91,-1552,-67,-1412,-18,-926,19],[-78,-1552,-60,-1412,-7,-919,0],[-111,-1552,-87,-1412,-31,-922,22],[-134,-1529,-107,-1389,-55,-891,-25],[-142,-1518,-114,-1378,-63,-888,-20],[-153,-1507,-124,-1367,-57,-884,-22],[-162,-1518,-130,-1378,-71,-895,-8],[-164,-1529,-130,-1389,-72,-898,-20],[-140,-1506,-105,-1366,-61,-884,-1],[-128,-1529,-94,-1389,-59,-908,-8]]],"Plate72/w-crossbow":[[[-9,-1466,-7,-1336,-13,-908,27],[-5,-1466,-3,-1336,-31,-905,3],[-19,-1466,-14,-1336,-32,-909,6],[-23,-1466,-17,-1336,-36,-910,36],[-23,-1466,-17,-1336,-32,-911,41],[-32,-1466,-24,-1336,-53,-909,-29],[-19,-1466,-16,-1336,-38,-909,22],[-16,-1454,-16,-1324,-38,-905,60],[-26,-1442,-24,-1312,-46,-901,35],[-28,-1453,-25,-1323,-40,-900,18],[-37,-1453,-33,-1323,-40,-902,33],[-23,-1453,-21,-1323,-47,-904,31],[-23,-1454,-19,-1324,-48,-907,16],[-9,-1442,-7,-1312,-4,-900,-34]],[[86,-1479,61,-1349,67,-932,-111],[86,-1479,62,-1349,67,-925,-79],[77,-1478,56,-1348,18,-918,-121],[86,-1478,63,-1348,52,-921,-76],[77,-1478,57,-1348,14,-911,-44],[73,-1478,55,-1348,23,-923,-87],[77,-1478,59,-1348,34,-921,-140],[82,-1478,63,-1348,35,-913,-62],[86,-1478,66,-1348,24,-908,-70],[82,-1465,63,-1335,23,-903,-89],[93,-1465,71,-1335,26,-898,-73],[95,-1465,72,-1335,29,-905,-17],[82,-1478,60,-1348,20,-912,-13],[77,-1466,55,-1336,37,-912,-71]],[[65,-1412,44,-1282,5,-853,115,[],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[77,-1406,53,-1276,26,-848,162,[],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[48,-1412,32,-1282,17,-842,112,[],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[58,-1406,40,-1276,4,-841,88,[],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[78,-1384,57,-1254,19,-819,74,[],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[73,-1381,56,-1251,29,-827,66,[[107,-1176,138,-1207,181,-1201,213,-1163,213,-1107,163,-989,13,-1008,113,-1101]],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[67,-1381,53,-1251,16,-821,47,[[57,-1194,88,-1226,132,-1219,163,-1182,163,-1126,113,-1008,-37,-1026,63,-1120]],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[96,-1375,77,-1245,37,-814,52,[[110,-1182,141,-1213,184,-1207,216,-1170,216,-1114,166,-995,16,-1014,116,-1107]],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[93,-1384,76,-1254,40,-816,31,[[119,-1188,150,-1219,194,-1213,225,-1176,225,-1120,175,-1001,26,-1020,125,-1114]],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[97,-1381,80,-1251,39,-817,87,[[116,-1176,147,-1207,191,-1201,222,-1163,222,-1107,172,-989,23,-1008,122,-1101]],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[85,-1384,71,-1254,25,-818,83,[[116,-1194,147,-1226,191,-1219,222,-1182,222,-1126,172,-1008,23,-1026,122,-1120]],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[100,-1372,79,-1242,42,-822,102,[[132,-1188,163,-1219,206,-1213,237,-1176,237,-1120,188,-1001,38,-1020,138,-1114]],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[86,-1378,64,-1248,40,-826,80,[[132,-1151,163,-1182,206,-1176,237,-1138,237,-1082,188,-964,38,-983,138,-1076]],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]],[87,-1378,62,-1248,34,-827,101,[],[-374,-56,100,-93,212,56,156,187,25,193,-100,280,-156,405,-193,504,-367,529,-405,467]]],[[27,-1431,17,-1301,-17,-832,99],[40,-1419,26,-1289,-5,-828,131],[38,-1418,25,-1288,-13,-832,115],[36,-1431,24,-1301,-14,-843,84],[40,-1430,29,-1300,0,-845,109],[53,-1430,41,-1300,7,-842,70],[47,-1431,38,-1301,10,-840,66],[49,-1418,43,-1288,9,-839,26],[53,-1418,47,-1288,9,-838,134],[61,-1418,55,-1288,33,-833,90],[55,-1407,50,-1277,20,-844,-28],[51,-1407,44,-1277,9,-838,80],[55,-1407,42,-1277,7,-846,87],[36,-1418,25,-1288,-9,-853,157]],[[1,-1425,1,-1295,2,-838,-58],[-10,-1414,-8,-1284,-13,-834,-121],[-5,-1414,-4,-1284,-15,-828,-81],[-14,-1413,-12,-1283,-9,-829,-99],[-7,-1413,-6,-1283,-19,-831,62],[-5,-1412,-3,-1282,-16,-824,-73],[-11,-1412,-7,-1282,-8,-827,-10],[14,-1413,14,-1283,10,-824,-45],[5,-1401,8,-1271,1,-825,2],[-5,-1413,1,-1283,-3,-833,24],[12,-1401,14,-1271,12,-830,60],[-3,-1401,2,-1271,0,-832,-18],[-9,-1413,-6,-1283,-2,-822,-10],[-22,-1412,-16,-1282,-14,-834,13]],[[-52,-1407,-36,-1277,-37,-838,-75],[-57,-1407,-39,-1277,-28,-840,-61],[-53,-1397,-37,-1267,-32,-835,-59],[-47,-1385,-34,-1255,-22,-824,-55],[-47,-1408,-34,-1278,-35,-848,-28],[-62,-1385,-47,-1255,-46,-842,10],[-58,-1384,-45,-1254,-49,-836,72],[-59,-1384,-45,-1254,-45,-842,78],[-64,-1395,-49,-1265,-54,-845,24],[-21,-1384,-17,-1254,-13,-843,40],[-73,-1384,-57,-1254,-39,-830,79],[-36,-1395,-28,-1265,-23,-842,37],[-16,-1418,-10,-1288,3,-847,-49],[-16,-1418,-9,-1288,-7,-863,-35]],[[-114,-1457,-81,-1327,-42,-877,133],[-124,-1447,-88,-1317,-24,-865,109],[-108,-1424,-77,-1294,-28,-856,49],[-110,-1435,-80,-1305,-19,-852,103],[-118,-1424,-87,-1294,-31,-850,66],[-116,-1423,-88,-1293,-21,-847,71],[-127,-1400,-99,-1270,-13,-836,63],[-141,-1423,-111,-1293,-40,-849,110],[-133,-1401,-106,-1271,-26,-836,79],[-140,-1411,-112,-1281,-41,-847,93],[-157,-1400,-125,-1270,-41,-829,134],[-144,-1400,-113,-1270,-38,-829,135],[-140,-1401,-104,-1271,-36,-827,163],[-125,-1412,-90,-1282,-39,-845,180]],[[-98,-1489,-71,-1359,-13,-894,-85],[-88,-1467,-62,-1337,-18,-876,-78],[-96,-1455,-69,-1325,2,-879,-99],[-93,-1455,-67,-1325,-24,-880,-58],[-81,-1455,-60,-1325,-10,-875,-20],[-98,-1443,-75,-1313,-11,-858,-41],[-108,-1455,-85,-1325,-22,-871,-58],[-137,-1443,-109,-1313,-42,-859,17],[-137,-1444,-110,-1314,-50,-867,-25],[-133,-1444,-108,-1314,-49,-856,-43],[-130,-1443,-106,-1313,-52,-860,-40],[-125,-1443,-100,-1313,-49,-859,-19],[-129,-1443,-97,-1313,-51,-867,-42],[-119,-1443,-87,-1313,-43,-872,-23]]],"Plate72/m-throw":[[[7,-1569,6,-1429,-4,-969,10],[7,-1556,7,-1416,-3,-963,39],[21,-1530,20,-1390,16,-943,11],[32,-1516,31,-1376,17,-915,80],[36,-1503,35,-1363,27,-910,22],[36,-1516,32,-1376,17,-905,114],[7,-1529,6,-1389,4,-916,5],[-17,-1503,-18,-1363,-33,-887,26],[-37,-1489,-37,-1349,-52,-889,46],[-57,-1476,-55,-1336,-71,-872,-8],[-53,-1476,-52,-1336,-63,-875,-15],[-43,-1490,-43,-1350,-65,-885,32],[-26,-1516,-24,-1376,-25,-910,21],[-19,-1531,-15,-1391,-35,-932,111]],[[148,-1572,108,-1432,32,-981,65],[108,-1570,76,-1430,12,-973,125],[88,-1532,57,-1392,17,-963,67],[88,-1531,54,-1391,6,-930,65],[62,-1505,32,-1365,15,-914,50],[66,-1518,42,-1378,-3,-917,118],[135,-1531,109,-1391,36,-936,50],[229,-1505,199,-1365,82,-911,120],[282,-1491,257,-1351,127,-895,137],[311,-1478,288,-1338,132,-899,80],[316,-1478,290,-1338,135,-891,116],[297,-1491,268,-1351,137,-914,90],[202,-1545,170,-1405,75,-953,114],[128,-1558,97,-1418,33,-982,74]],[[58,-1468,38,-1328,35,-883,-95],[48,-1472,27,-1332,31,-884,-49],[14,-1443,-6,-1303,-10,-864,56],[2,-1446,-23,-1306,-31,-850,46,[[4,-1295,16,-1338,54,-1357,91,-1338,116,-1295,98,-1232,41,-1163,-109,-1169]]],[9,-1438,-20,-1298,-21,-840,50,[[-202,-1353,-189,-1390,-146,-1409,-96,-1409,-71,-1378,-64,-1327,-40,-1172,-158,-1172,-171,-1271]]],[27,-1430,4,-1290,-1,-826,32,[[-230,-1348,-211,-1392,-167,-1417,-124,-1410,-98,-1379,-48,-1266,-5,-1179,-136,-1185,-186,-1273]]],[99,-1421,85,-1281,26,-829,73,[[-86,-1357,-68,-1407,-30,-1431,20,-1419,39,-1375,45,-1326,51,-1175,-68,-1169,-49,-1282]]],[192,-1406,188,-1266,101,-822,13,[[252,-1384,277,-1427,320,-1446,370,-1427,389,-1390,358,-1308,333,-1140,239,-1140,258,-1277]]],[322,-1393,316,-1253,133,-819,133],[413,-1393,399,-1253,215,-819,135],[385,-1391,377,-1251,195,-819,122],[346,-1389,334,-1249,167,-812,36],[209,-1488,188,-1348,158,-887,23],[116,-1498,89,-1358,64,-906,43]],[[64,-1496,44,-1356,-4,-922,54],[53,-1509,33,-1369,-5,-945,46],[19,-1509,-1,-1369,-27,-935,24],[-1,-1483,-22,-1343,-52,-928,14],[-7,-1484,-30,-1344,-28,-902,45],[12,-1470,-6,-1330,-35,-905,16],[121,-1432,98,-1292,49,-872,48],[208,-1419,191,-1279,113,-863,57],[322,-1355,301,-1215,191,-835,18],[347,-1329,333,-1189,233,-819,7],[351,-1318,335,-1178,258,-804,-25],[294,-1355,280,-1215,192,-806,271],[167,-1458,150,-1318,92,-861,208],[79,-1509,62,-1369,28,-922,-131]],[[11,-1503,8,-1363,19,-926,-41],[2,-1515,0,-1375,26,-939,-15],[-7,-1502,-9,-1362,5,-918,22],[-13,-1476,-16,-1336,-22,-910,84],[-44,-1476,-40,-1336,-45,-902,10],[-13,-1476,-15,-1336,-30,-889,6],[13,-1463,9,-1323,34,-896,-14],[17,-1384,18,-1244,28,-847,-33],[41,-1345,41,-1205,50,-825,-1],[61,-1319,58,-1179,55,-806,16],[37,-1332,40,-1192,71,-782,-98],[26,-1345,30,-1205,1,-898,70],[15,-1436,16,-1296,85,-871,-115],[-2,-1503,-1,-1363,13,-943,-11]],[[-98,-1498,-70,-1358,-83,-881,2],[-91,-1498,-63,-1358,-69,-882,-60],[-71,-1499,-44,-1359,-49,-887,-125],[-54,-1487,-28,-1347,-24,-854,-149],[-32,-1476,-10,-1336,9,-856,-163],[-58,-1454,-36,-1314,-32,-818,-117],[-88,-1422,-73,-1282,-44,-810,-32],[-177,-1376,-161,-1236,-106,-758,99],[-251,-1321,-234,-1181,-155,-726,72],[-286,-1309,-269,-1169,-177,-713,165],[-273,-1309,-259,-1169,-160,-721,105],[-256,-1331,-238,-1191,-136,-735,76],[-154,-1431,-134,-1291,-99,-818,101],[-97,-1465,-74,-1325,-78,-842,17]],[[-77,-1525,-53,-1385,3,-914,-20],[-82,-1504,-53,-1364,9,-902,11],[-59,-1491,-28,-1351,25,-872,-112],[-13,-1491,14,-1351,57,-863,-73],[-1,-1492,27,-1352,63,-863,-105],[-45,-1479,-18,-1339,45,-856,-88],[-134,-1469,-111,-1329,-22,-857,-41],[-266,-1447,-244,-1307,-113,-855,-137],[-403,-1402,-376,-1262,-175,-817,-237],[-453,-1380,-430,-1240,-219,-804,-222],[-437,-1391,-416,-1251,-231,-820,-203],[-387,-1403,-365,-1263,-175,-816,-250],[-227,-1479,-201,-1339,-103,-880,-171],[-103,-1535,-80,-1395,-2,-925,-56]],[[-76,-1531,-54,-1391,-12,-898,-1],[-76,-1554,-50,-1414,-14,-922,-14],[-47,-1509,-21,-1369,-2,-894,16],[-35,-1510,-4,-1370,13,-892,-34],[-21,-1509,9,-1369,19,-887,-2],[-35,-1498,-11,-1358,27,-885,-30],[-136,-1498,-109,-1358,-64,-875,-29],[-254,-1498,-226,-1358,-126,-870,-119],[-368,-1475,-335,-1335,-157,-869,-68],[-379,-1453,-356,-1313,-177,-858,-115],[-386,-1454,-361,-1314,-186,-855,-105],[-348,-1464,-322,-1324,-166,-861,-114],[-231,-1510,-198,-1370,-124,-891,-59],[-117,-1532,-91,-1392,-41,-906,-34]]],"Plate72/w-throw":[[[16,-1490,12,-1360,0,-904,5],[2,-1503,2,-1373,-13,-900,27],[10,-1478,11,-1348,1,-879,58],[30,-1439,28,-1309,22,-857,-11],[40,-1439,37,-1309,44,-852,-18],[32,-1451,29,-1321,28,-860,42],[-3,-1451,-1,-1321,-3,-861,41],[-7,-1426,-10,-1296,-18,-839,-8],[-46,-1413,-43,-1283,-55,-834,7],[-33,-1399,-37,-1269,-70,-838,128],[-42,-1387,-43,-1257,-91,-836,66],[-33,-1400,-35,-1270,-65,-842,37],[-24,-1438,-23,-1308,-25,-867,-59],[-7,-1439,-6,-1309,-6,-874,-8]],[[96,-1494,68,-1364,42,-911,65],[90,-1481,62,-1351,50,-905,55],[67,-1481,42,-1351,24,-895,86],[67,-1455,38,-1325,21,-890,65],[56,-1443,29,-1313,9,-875,66],[84,-1479,56,-1349,26,-891,107],[107,-1480,88,-1350,29,-890,122],[199,-1416,175,-1286,93,-867,188],[252,-1428,232,-1298,99,-878,137],[297,-1414,274,-1284,131,-865,123],[274,-1415,256,-1285,128,-869,170],[265,-1415,241,-1285,108,-886,207],[181,-1441,153,-1311,87,-907,217],[133,-1429,101,-1299,61,-895,63]],[[22,-1413,12,-1283,5,-849,-15,[],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[26,-1402,11,-1272,-5,-839,-23,[],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[16,-1396,-4,-1266,-35,-821,40,[[121,-1190,153,-1244,202,-1266,252,-1239,279,-1157,153,-1108,93,-1064]],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[-6,-1380,-27,-1250,-64,-798,68,[[-109,-1179,-60,-1255,-16,-1272,22,-1266,50,-1239,50,-1190,11,-1113,-92,-993,-229,-1015]],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[33,-1388,-1,-1258,-22,-788,124,[[-218,-1304,-202,-1348,-158,-1370,-114,-1359,-87,-1321,-82,-1277,-87,-1255,-38,-1081,-142,-1031,-180,-1228]],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[56,-1380,27,-1250,5,-782,120,[[-188,-1315,-161,-1354,-133,-1365,-84,-1359,-57,-1326,-62,-1277,-52,-1233,-13,-1086,-106,-1026,-155,-1233]],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[140,-1366,115,-1236,57,-783,128,[[-43,-1310,-27,-1348,11,-1381,50,-1381,82,-1348,88,-1283,88,-1233,104,-1075,-5,-1010,-27,-1255]],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[238,-1331,220,-1201,129,-765,44,[[260,-1294,287,-1332,314,-1343,347,-1337,374,-1304,380,-1283,364,-1239,358,-999,227,-999,282,-1195,276,-1239,254,-1266]],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[291,-1306,288,-1176,141,-748,107,[],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[310,-1298,317,-1168,148,-734,119,[],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[357,-1306,350,-1176,188,-752,59,[],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[342,-1303,326,-1173,180,-763,34,[],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[151,-1396,143,-1266,100,-837,31,[],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]],[104,-1396,81,-1266,53,-855,66,[],[-328,-49,87,-82,186,49,137,164,22,169,-87,246,-137,355,-169,442,-322,464,-355,410]]],[[42,-1413,29,-1283,-25,-855,128],[34,-1413,19,-1283,-26,-849,162],[4,-1401,-11,-1271,-43,-828,107],[9,-1400,-14,-1270,-29,-824,63],[-3,-1400,-25,-1270,-29,-814,82],[25,-1400,5,-1270,-20,-814,58],[73,-1399,61,-1269,11,-815,107],[166,-1324,157,-1194,62,-781,166],[257,-1286,249,-1156,134,-760,106],[300,-1260,293,-1130,172,-753,-26],[304,-1260,294,-1130,187,-772,-28],[278,-1287,265,-1157,175,-781,85],[164,-1363,146,-1233,96,-807,14],[66,-1388,52,-1258,12,-831,158]],[[-3,-1422,-2,-1292,-5,-837,-17],[-20,-1421,-16,-1291,-16,-833,-59],[-16,-1443,-16,-1313,-9,-854,-30],[-28,-1433,-27,-1303,-17,-855,-73],[-33,-1421,-32,-1291,-28,-832,-20],[-28,-1399,-26,-1269,-6,-806,-73],[-16,-1399,-13,-1269,-3,-807,-15],[10,-1310,12,-1180,20,-744,-24],[32,-1254,33,-1124,42,-721,-64],[41,-1231,43,-1101,36,-703,47],[41,-1231,42,-1101,66,-705,-197],[39,-1254,39,-1124,76,-719,-167],[32,-1354,28,-1224,51,-798,-127],[6,-1399,5,-1269,3,-821,14]],[[-70,-1425,-49,-1295,-15,-817,19],[-69,-1414,-46,-1284,-27,-795,-85],[-59,-1404,-36,-1274,-5,-819,-155],[-40,-1414,-18,-1284,-26,-822,-175],[-23,-1403,-4,-1273,-14,-816,-110],[-55,-1382,-35,-1252,-27,-799,-267],[-131,-1347,-105,-1217,-45,-767,-182],[-181,-1290,-162,-1160,-109,-699,98],[-230,-1245,-215,-1115,-115,-657,-46],[-261,-1244,-247,-1114,-144,-668,-26],[-255,-1244,-242,-1114,-140,-669,-70],[-232,-1267,-217,-1137,-119,-687,-7],[-140,-1348,-122,-1218,-67,-756,-14],[-79,-1404,-61,-1274,-26,-776,67]],[[-110,-1450,-78,-1320,-96,-867,110],[-103,-1450,-69,-1320,-50,-863,16],[-60,-1428,-29,-1298,-22,-845,-23],[-41,-1417,-8,-1287,2,-832,-47],[-40,-1416,-4,-1286,-6,-835,-49],[-59,-1393,-30,-1263,-6,-814,-44],[-175,-1394,-141,-1264,-88,-818,41],[-287,-1382,-256,-1252,-181,-821,-110],[-376,-1325,-351,-1195,-206,-792,-223],[-457,-1302,-427,-1172,-249,-763,-281],[-442,-1302,-414,-1172,-231,-760,-241],[-387,-1302,-360,-1172,-197,-765,-271],[-224,-1393,-198,-1263,-137,-847,-111],[-122,-1416,-94,-1286,-86,-850,-75]],[[-85,-1464,-60,-1334,-13,-862,-57],[-87,-1464,-58,-1334,-8,-873,-82],[-69,-1462,-38,-1332,2,-873,-61],[-48,-1451,-16,-1321,23,-859,-40],[-33,-1439,-1,-1309,25,-857,-24],[-41,-1440,-16,-1310,21,-854,-16],[-108,-1428,-87,-1298,-9,-849,-55],[-188,-1394,-174,-1264,-107,-812,-61],[-326,-1382,-300,-1252,-186,-799,-117],[-357,-1383,-336,-1253,-222,-806,-56],[-346,-1371,-326,-1241,-199,-803,-6],[-330,-1371,-304,-1241,-185,-810,-19],[-205,-1428,-178,-1298,-88,-838,-128],[-135,-1430,-103,-1300,-41,-862,-85]]],"Plate72/m-channel":[[[1,-1553,1,-1413,-7,-929,0],[9,-1565,8,-1425,5,-940,-14],[12,-1565,9,-1425,4,-939,15],[1,-1554,2,-1414,3,-937,-6],[-3,-1541,-2,-1401,-17,-923,26],[-12,-1541,-9,-1401,-11,-924,-3],[-3,-1540,-4,-1400,-13,-924,-23],[0,-1502,-3,-1362,-10,-883,10],[-2,-1515,-6,-1375,-14,-903,11],[-18,-1503,-19,-1363,-17,-885,7],[-16,-1515,-17,-1375,-14,-893,-16],[-22,-1515,-21,-1375,-26,-898,-5],[-13,-1503,-12,-1363,-28,-881,3],[-9,-1516,-7,-1376,-11,-900,-23]],[[119,-1578,86,-1438,10,-973,71],[119,-1579,86,-1439,30,-970,75],[125,-1579,93,-1439,-5,-971,124],[130,-1579,98,-1439,16,-975,-26],[134,-1568,105,-1428,7,-967,62],[125,-1578,102,-1438,1,-971,46],[111,-1568,94,-1428,11,-969,33],[139,-1541,118,-1401,-3,-950,64],[139,-1541,120,-1401,9,-953,22],[131,-1541,114,-1401,6,-955,23],[121,-1541,107,-1401,6,-956,13],[125,-1540,106,-1400,-3,-954,34],[98,-1541,77,-1401,-4,-951,-11],[111,-1541,82,-1401,21,-953,17]],[[64,-1470,43,-1330,-51,-890,24],[63,-1468,42,-1328,-38,-908,-149],[59,-1469,42,-1329,-13,-879,88],[57,-1465,42,-1325,-15,-879,50],[61,-1459,52,-1319,7,-857,12],[62,-1452,58,-1312,32,-853,-50],[63,-1452,64,-1312,45,-858,-91],[52,-1456,62,-1316,31,-868,-80],[50,-1464,63,-1324,43,-868,-102],[53,-1466,68,-1326,5,-863,-75],[60,-1461,73,-1321,18,-864,-70],[60,-1460,66,-1320,16,-865,-74],[58,-1458,51,-1318,-22,-875,72],[64,-1458,46,-1318,-33,-875,103]],[[72,-1530,51,-1390,46,-888,-259],[87,-1519,61,-1379,28,-881,-179],[91,-1507,66,-1367,56,-876,-224],[77,-1507,57,-1367,37,-870,-203],[81,-1507,65,-1367,11,-869,-134],[75,-1506,65,-1366,4,-871,-57],[86,-1518,78,-1378,28,-876,-68],[120,-1469,108,-1329,50,-886,47],[145,-1470,130,-1330,41,-894,122],[170,-1469,150,-1329,59,-893,65],[147,-1469,133,-1329,45,-883,79],[156,-1469,135,-1329,61,-874,128],[122,-1470,97,-1330,50,-858,-49],[113,-1494,84,-1354,82,-879,-133]],[[-12,-1499,-9,-1359,10,-921,-31],[-23,-1499,-18,-1359,2,-927,-63],[-8,-1500,-7,-1360,15,-919,-25],[-12,-1498,-10,-1358,1,-930,34],[3,-1476,2,-1336,15,-912,38],[-15,-1454,-11,-1314,12,-885,-11],[-4,-1454,-1,-1314,1,-888,18],[7,-1454,9,-1314,1,-882,47],[-4,-1454,1,-1314,-14,-884,56],[14,-1454,16,-1314,1,-881,47],[3,-1454,8,-1314,21,-873,62],[3,-1454,6,-1314,4,-873,49],[-14,-1476,-9,-1336,18,-905,-51],[-21,-1498,-15,-1358,3,-918,36]],[[-119,-1499,-86,-1359,-62,-891,-99],[-110,-1499,-80,-1359,-61,-892,-65],[-121,-1489,-90,-1349,-69,-886,-14],[-107,-1488,-81,-1348,-60,-868,-39],[-115,-1467,-90,-1327,-63,-863,-16],[-120,-1434,-98,-1294,-57,-833,-65],[-111,-1433,-94,-1293,-65,-834,-83],[-126,-1455,-108,-1315,-80,-823,-88],[-139,-1433,-119,-1293,-68,-813,-96],[-144,-1421,-124,-1281,-74,-805,-88],[-139,-1433,-120,-1293,-48,-818,-104],[-124,-1421,-105,-1281,-60,-799,-75],[-92,-1434,-73,-1294,-31,-824,-111],[-96,-1479,-70,-1339,-50,-873,-63]],[[-119,-1539,-84,-1399,-8,-903,-139],[-84,-1528,-58,-1388,20,-891,-144],[-105,-1506,-76,-1366,1,-873,-187],[-128,-1495,-96,-1355,-24,-871,-162],[-148,-1473,-117,-1333,-41,-853,-122],[-178,-1463,-146,-1323,-56,-846,-180],[-151,-1462,-130,-1322,-38,-854,-133],[-192,-1474,-167,-1334,-65,-861,-129],[-203,-1473,-178,-1333,-64,-871,-123],[-201,-1473,-179,-1333,-71,-867,-152],[-206,-1473,-182,-1333,-72,-861,-121],[-197,-1483,-169,-1343,-71,-865,-149],[-118,-1485,-96,-1345,-1,-870,-121],[-116,-1496,-85,-1356,-11,-889,-201]],[[-82,-1564,-58,-1424,-18,-947,24],[-90,-1553,-64,-1413,-24,-937,6],[-85,-1553,-62,-1413,-28,-928,-1],[-97,-1543,-72,-1403,-18,-928,-37],[-125,-1542,-98,-1402,-42,-917,-40],[-133,-1542,-109,-1402,-42,-929,-39],[-158,-1530,-132,-1390,-46,-910,-22],[-171,-1519,-147,-1379,-72,-896,-17],[-176,-1519,-154,-1379,-80,-887,-44],[-176,-1508,-156,-1368,-71,-888,-47],[-189,-1508,-165,-1368,-80,-887,-53],[-190,-1530,-160,-1390,-68,-899,-50],[-133,-1542,-106,-1402,-55,-915,-26],[-120,-1564,-89,-1424,-43,-922,-45]]],"Plate72/w-channel":[[[21,-1488,16,-1358,-11,-922,-23],[-1,-1476,0,-1346,-23,-911,-10],[3,-1475,3,-1345,-15,-903,-5],[-1,-1475,0,-1345,-13,-896,-22],[-5,-1462,-4,-1332,-26,-897,6],[-12,-1461,-10,-1331,-23,-884,4],[-23,-1448,-19,-1318,-36,-876,24],[5,-1461,0,-1331,-7,-885,-51],[-30,-1462,-26,-1332,-42,-886,14],[-19,-1435,-19,-1305,-36,-867,-2],[-16,-1449,-17,-1319,-38,-880,11],[-14,-1448,-15,-1318,-38,-885,-34],[-14,-1435,-12,-1305,-33,-871,-55],[-14,-1435,-11,-1305,-19,-874,-32]],[[71,-1489,50,-1359,65,-925,-46],[65,-1463,45,-1333,55,-910,-19],[80,-1463,59,-1333,64,-925,-53],[76,-1476,58,-1346,80,-922,-23],[73,-1462,59,-1332,63,-919,-106],[94,-1462,78,-1332,23,-906,-131],[100,-1475,85,-1345,14,-892,53],[109,-1449,95,-1319,51,-906,-190],[109,-1449,96,-1319,48,-892,0],[96,-1449,87,-1319,35,-885,-6],[118,-1449,103,-1319,49,-898,-162],[122,-1449,103,-1319,37,-910,-153],[96,-1463,76,-1333,83,-926,-157],[100,-1463,74,-1333,79,-912,10]],[[80,-1403,55,-1273,20,-861,-109,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[80,-1397,55,-1267,-3,-848,-19,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[80,-1388,58,-1258,2,-838,117,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[102,-1386,77,-1256,36,-831,27,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[90,-1383,73,-1253,54,-828,45,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[104,-1377,89,-1247,57,-814,15,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[102,-1375,92,-1245,44,-818,-16,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[151,-1366,135,-1236,77,-807,-70,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[148,-1371,135,-1241,88,-815,-104,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[159,-1375,145,-1245,82,-813,-72,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[157,-1366,143,-1236,93,-807,-63,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[202,-1369,171,-1239,109,-802,-25,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[129,-1386,103,-1256,39,-842,42,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]],[123,-1386,91,-1256,41,-839,170,[],[-338,-51,90,-85,192,51,141,169,23,175,-90,254,-141,366,-175,456,-333,479,-366,423]]],[[30,-1413,19,-1283,14,-842,-109],[34,-1400,22,-1270,30,-837,-192],[56,-1413,39,-1283,19,-843,-14],[47,-1413,35,-1283,1,-839,-22],[73,-1413,58,-1283,17,-831,-39],[92,-1400,77,-1270,15,-817,-39],[92,-1413,82,-1283,18,-817,-20],[98,-1375,91,-1245,33,-794,-14],[77,-1375,78,-1245,31,-800,-1],[83,-1387,84,-1257,53,-815,-86],[87,-1375,87,-1245,44,-800,-77],[83,-1387,79,-1257,42,-804,-174],[83,-1388,68,-1258,34,-823,-12],[57,-1402,42,-1272,18,-835,-81]],[[-2,-1411,-2,-1281,-8,-854,-137],[-4,-1412,-4,-1282,-11,-853,-84],[0,-1425,0,-1295,-10,-858,-9],[0,-1411,-1,-1281,-7,-834,-8],[15,-1424,11,-1294,-5,-838,17],[8,-1400,7,-1270,-7,-817,-21],[8,-1412,8,-1282,-8,-835,-26],[7,-1374,8,-1244,-8,-816,67],[3,-1373,6,-1243,-4,-794,73],[9,-1373,12,-1243,-7,-795,25],[-2,-1373,3,-1243,-2,-796,31],[9,-1386,10,-1256,-4,-799,51],[2,-1399,3,-1269,-2,-820,-7],[-13,-1400,-9,-1270,-18,-824,-71]],[[-58,-1416,-41,-1286,-12,-867,-49],[-55,-1426,-38,-1296,-2,-849,-94],[-64,-1414,-47,-1284,0,-836,-83],[-73,-1414,-56,-1284,-15,-839,-179],[-70,-1392,-56,-1262,-8,-820,-120],[-87,-1370,-72,-1240,-20,-795,-161],[-79,-1347,-70,-1217,-19,-794,-126],[-100,-1337,-88,-1207,-25,-783,-123],[-100,-1336,-89,-1206,-18,-778,-135],[-115,-1349,-101,-1219,-36,-794,-93],[-113,-1348,-99,-1218,-31,-793,-41],[-104,-1349,-89,-1219,-25,-792,-56],[-66,-1360,-53,-1230,-8,-816,10],[-41,-1372,-29,-1242,3,-816,-126]],[[-94,-1441,-66,-1311,-41,-859,100],[-90,-1420,-63,-1290,-30,-837,9],[-113,-1430,-82,-1300,-44,-847,64],[-119,-1418,-89,-1288,-47,-821,26],[-130,-1407,-103,-1277,-54,-818,45],[-138,-1395,-115,-1265,-52,-826,55],[-160,-1384,-137,-1254,-77,-806,-8],[-198,-1397,-170,-1267,-107,-829,44],[-197,-1397,-172,-1267,-99,-838,41],[-204,-1406,-179,-1276,-97,-823,62],[-183,-1407,-163,-1277,-75,-827,56],[-184,-1418,-157,-1288,-74,-838,129],[-160,-1429,-127,-1299,-70,-855,52],[-129,-1441,-95,-1311,-48,-873,99]],[[-106,-1483,-76,-1353,-32,-914,-71],[-104,-1482,-74,-1352,-19,-908,-70],[-98,-1483,-71,-1353,-18,-912,-66],[-85,-1472,-63,-1342,-17,-902,-64],[-102,-1470,-81,-1340,-26,-901,-94],[-115,-1470,-95,-1340,-40,-894,-82],[-143,-1468,-120,-1338,-55,-880,-124],[-156,-1425,-134,-1295,-62,-851,25],[-192,-1436,-164,-1306,-86,-858,13],[-200,-1436,-172,-1306,-82,-860,-28],[-171,-1436,-150,-1306,-67,-855,-9],[-165,-1436,-141,-1306,-67,-859,-15],[-141,-1448,-111,-1318,-47,-883,-165],[-116,-1449,-86,-1319,-33,-891,-72]]],"Plate72/m-wand":[[[15,-1553,11,-1413,5,-936,10],[1,-1553,-1,-1413,-7,-925,-7],[-15,-1526,-15,-1386,-29,-911,15],[-23,-1526,-24,-1386,-41,-897,-32],[-34,-1525,-33,-1385,-30,-894,-24],[-25,-1513,-24,-1373,-18,-882,-12],[-36,-1538,-28,-1398,-33,-906,-30],[16,-1527,17,-1387,6,-903,32],[27,-1514,30,-1374,34,-899,38],[36,-1526,39,-1386,44,-901,21],[40,-1538,42,-1398,34,-915,66],[29,-1526,32,-1386,25,-905,22],[14,-1526,15,-1386,1,-925,85],[-6,-1526,-3,-1386,-7,-923,-9]],[[79,-1558,55,-1418,-14,-918,10],[63,-1534,40,-1394,-8,-911,6],[52,-1507,24,-1367,-28,-894,4],[35,-1506,4,-1366,-43,-880,113],[35,-1493,1,-1353,-55,-877,72],[44,-1493,16,-1353,-45,-878,25],[98,-1507,73,-1367,-3,-876,23],[177,-1493,152,-1353,62,-876,28],[221,-1493,203,-1353,94,-870,45],[269,-1467,250,-1327,121,-863,-20],[259,-1467,241,-1327,131,-861,41],[244,-1467,222,-1327,119,-875,41],[161,-1494,136,-1354,56,-892,33],[115,-1507,87,-1367,21,-911,-35]],[[67,-1475,45,-1335,52,-903,-62],[38,-1481,20,-1341,15,-895,-50],[6,-1463,-13,-1323,-5,-882,-51],[11,-1450,-16,-1310,-27,-863,52],[21,-1457,-12,-1317,-17,-856,67],[58,-1464,24,-1324,3,-864,57],[96,-1457,72,-1317,27,-849,55],[181,-1432,159,-1292,64,-835,123],[236,-1446,221,-1306,111,-846,113],[248,-1458,241,-1318,121,-853,113],[259,-1457,248,-1317,135,-852,123],[283,-1462,258,-1322,177,-858,109],[171,-1481,146,-1341,86,-885,24],[124,-1482,92,-1342,73,-903,-27]],[[76,-1504,54,-1364,28,-894,75],[41,-1490,25,-1350,1,-878,158],[77,-1490,49,-1350,42,-878,95],[67,-1477,37,-1337,44,-893,140],[51,-1477,24,-1337,36,-886,132],[47,-1477,26,-1337,36,-888,91],[52,-1451,39,-1311,18,-873,136],[128,-1452,109,-1312,65,-867,55],[146,-1413,134,-1273,76,-832,67],[205,-1414,184,-1274,94,-829,69],[153,-1413,144,-1273,75,-836,-33],[164,-1413,148,-1273,84,-824,185],[120,-1452,99,-1312,71,-850,79],[88,-1478,65,-1338,80,-883,-160]],[[-10,-1466,-8,-1326,2,-869,7],[-14,-1465,-9,-1325,1,-865,-54],[14,-1479,15,-1339,19,-875,-26],[21,-1466,22,-1326,36,-865,-71],[-1,-1466,7,-1326,32,-861,-63],[12,-1466,14,-1326,20,-843,-23],[3,-1427,3,-1287,-6,-828,4],[-40,-1414,-35,-1274,-15,-833,-47],[-49,-1402,-46,-1262,-50,-821,18],[-36,-1363,-39,-1223,-21,-791,-82],[-49,-1388,-49,-1248,-20,-810,-94],[-49,-1388,-47,-1248,-25,-811,-83],[-29,-1440,-27,-1300,-27,-850,45],[-27,-1479,-21,-1339,-14,-893,-36]],[[-73,-1517,-51,-1377,-32,-892,126],[-53,-1507,-33,-1367,-27,-884,109],[-22,-1496,-2,-1356,-1,-885,43],[11,-1495,30,-1355,8,-863,78],[9,-1485,32,-1345,10,-860,95],[-6,-1497,13,-1357,7,-869,45],[-55,-1484,-41,-1344,-5,-858,38],[-149,-1451,-131,-1311,-98,-838,90],[-213,-1418,-198,-1278,-125,-822,68],[-241,-1418,-228,-1278,-161,-817,139],[-242,-1418,-228,-1278,-155,-823,81],[-215,-1429,-201,-1289,-151,-833,157],[-129,-1473,-112,-1333,-72,-867,102],[-79,-1506,-60,-1366,-29,-898,30]],[[-88,-1552,-61,-1412,-18,-924,-124],[-82,-1541,-53,-1401,-24,-910,-136],[-52,-1518,-22,-1378,11,-894,-91],[-35,-1496,-2,-1356,1,-867,-28],[-15,-1485,16,-1345,21,-874,-79],[-24,-1474,1,-1334,13,-858,-21],[-97,-1485,-73,-1345,-23,-866,-104],[-182,-1496,-160,-1356,-85,-890,-107],[-263,-1474,-241,-1334,-136,-872,-67],[-315,-1464,-291,-1324,-165,-878,-114],[-282,-1474,-265,-1334,-141,-887,-121],[-271,-1485,-248,-1345,-125,-892,-125],[-192,-1496,-162,-1356,-98,-903,-97],[-99,-1509,-74,-1369,-17,-930,-169]],[[-80,-1517,-57,-1377,-12,-901,-126],[-82,-1528,-56,-1388,-2,-910,-49],[-61,-1517,-37,-1377,-8,-906,-78],[-59,-1517,-32,-1377,22,-912,-58],[-61,-1505,-32,-1365,9,-886,-97],[-63,-1495,-38,-1355,20,-896,-133],[-98,-1462,-74,-1322,-6,-874,-24],[-152,-1506,-127,-1366,-34,-896,-147],[-190,-1495,-166,-1355,-65,-898,-72],[-225,-1517,-199,-1377,-72,-895,-195],[-219,-1528,-194,-1388,-69,-911,-159],[-195,-1517,-171,-1377,-49,-907,-61],[-156,-1528,-126,-1388,-35,-928,-27],[-117,-1551,-87,-1411,-30,-941,-65]]],"Plate72/w-wand":[[[-3,-1469,-2,-1339,-10,-902,-24],[-13,-1469,-11,-1339,-13,-902,-19],[-17,-1443,-17,-1313,-8,-872,-40],[-26,-1417,-25,-1287,-24,-854,-23],[-64,-1431,-55,-1301,-40,-860,-35],[-47,-1456,-40,-1326,-36,-878,-24],[-34,-1443,-26,-1313,-18,-866,-53],[17,-1443,17,-1313,-1,-879,64],[47,-1443,44,-1313,24,-879,23],[51,-1443,50,-1313,35,-879,9],[51,-1443,50,-1313,47,-874,2],[47,-1443,45,-1313,41,-881,-34],[13,-1443,14,-1313,15,-887,-37],[-7,-1457,-4,-1327,-17,-895,-22]],[[77,-1473,54,-1343,8,-904,78],[68,-1461,44,-1331,-16,-893,48],[60,-1447,31,-1317,-23,-871,26],[22,-1435,-4,-1305,-70,-866,43],[17,-1422,-10,-1292,-83,-854,41],[30,-1410,6,-1280,-51,-855,22],[52,-1422,38,-1292,-39,-856,37],[162,-1447,140,-1317,63,-875,79],[223,-1435,203,-1305,101,-870,72],[245,-1435,228,-1305,124,-866,100],[255,-1435,235,-1305,135,-860,114],[234,-1435,213,-1305,117,-871,78],[170,-1447,142,-1317,50,-880,96],[111,-1448,84,-1318,17,-893,50]],[[64,-1436,43,-1306,42,-865,16,[],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[74,-1418,47,-1288,32,-845,51,[[196,-1240,220,-1281,255,-1292,295,-1257,289,-1182,214,-1124,167,-1170]],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[55,-1406,25,-1276,30,-846,-34,[],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[39,-1395,6,-1265,37,-829,-5,[],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[-11,-1389,-34,-1259,-25,-819,35,[],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[36,-1372,10,-1242,9,-804,17,[[153,-1211,182,-1252,223,-1252,257,-1222,263,-1141,176,-1083,124,-1118]],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[99,-1357,74,-1227,55,-808,58,[[228,-1176,246,-1222,298,-1228,333,-1182,327,-1083,205,-1065]],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[178,-1337,155,-1207,100,-791,77,[[266,-1182,301,-1205,330,-1199,359,-1158,359,-1071,255,-1083]],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[204,-1348,194,-1218,113,-763,52,[],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[285,-1331,265,-1201,162,-761,117,[],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[267,-1319,251,-1189,141,-764,73,[],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[285,-1319,256,-1189,163,-766,97,[],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[146,-1412,126,-1282,61,-852,10,[],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]],[105,-1406,79,-1276,45,-857,-35,[[217,-1252,246,-1281,287,-1281,321,-1252,316,-1176,246,-1118,205,-1164]],[-349,-52,93,-87,198,52,145,175,23,180,-93,262,-145,378,-180,471,-343,494,-378,436]]],[[19,-1395,11,-1265,-14,-851,89],[9,-1408,2,-1278,-22,-877,20],[0,-1406,-8,-1276,-42,-871,103],[13,-1383,-2,-1253,-34,-843,146],[17,-1382,0,-1252,-17,-832,116],[27,-1382,12,-1252,-14,-831,138],[47,-1381,36,-1251,13,-834,99],[111,-1330,95,-1200,57,-803,39],[134,-1330,123,-1200,79,-803,14],[153,-1343,143,-1213,95,-820,34],[144,-1330,136,-1200,105,-808,51],[153,-1344,138,-1214,95,-821,125],[92,-1381,77,-1251,35,-841,-14],[57,-1381,42,-1251,27,-873,12]],[[-17,-1408,-12,-1278,-2,-841,-52],[-17,-1407,-12,-1277,11,-836,-125],[-8,-1395,-2,-1265,21,-828,-68],[-8,-1394,0,-1264,12,-829,-13],[-8,-1382,1,-1252,-8,-818,74],[15,-1394,16,-1264,13,-808,17],[-2,-1381,-1,-1251,6,-795,-47],[-36,-1369,-31,-1239,-27,-799,8],[-43,-1356,-41,-1226,-19,-789,-59],[-64,-1343,-59,-1213,-40,-780,-86],[-55,-1344,-53,-1214,-44,-790,-1],[-80,-1356,-70,-1226,-51,-784,12],[-67,-1356,-55,-1226,-32,-803,-78],[-46,-1382,-36,-1252,-23,-826,-46]],[[-43,-1426,-29,-1296,-3,-811,-13],[-6,-1426,2,-1296,24,-812,60],[16,-1416,26,-1286,28,-810,26],[11,-1404,29,-1274,31,-793,56],[39,-1394,52,-1264,40,-793,61],[27,-1403,37,-1273,21,-799,-9],[-13,-1393,-9,-1263,21,-784,-9],[-122,-1381,-110,-1251,-67,-785,24],[-179,-1348,-170,-1218,-105,-766,51],[-224,-1348,-213,-1218,-137,-768,42],[-216,-1349,-206,-1219,-130,-766,13],[-170,-1359,-165,-1229,-101,-772,10],[-120,-1371,-105,-1241,-69,-796,67],[-39,-1404,-30,-1274,-19,-829,20]],[[-74,-1454,-51,-1324,1,-853,-218],[-61,-1433,-38,-1303,19,-836,-247],[-42,-1421,-16,-1291,8,-835,-197],[-20,-1400,8,-1270,2,-806,-109],[12,-1409,34,-1279,11,-815,-66],[-9,-1410,11,-1280,-2,-812,-101],[-79,-1398,-59,-1268,-14,-808,-155],[-182,-1409,-158,-1279,-69,-828,-205],[-245,-1398,-225,-1268,-124,-819,-85],[-292,-1399,-271,-1269,-155,-814,-79],[-289,-1398,-267,-1268,-154,-813,-78],[-259,-1398,-237,-1268,-126,-812,-111],[-170,-1421,-144,-1291,-58,-816,-219],[-109,-1454,-82,-1324,-32,-863,-80]],[[-90,-1477,-64,-1347,-27,-871,49],[-75,-1477,-51,-1347,-28,-878,17],[-72,-1455,-46,-1325,-6,-858,-5],[-65,-1454,-37,-1324,-27,-855,30],[-76,-1432,-44,-1302,-23,-843,-30],[-78,-1433,-49,-1303,-29,-846,5],[-114,-1431,-86,-1301,-67,-845,41],[-136,-1431,-114,-1301,-74,-854,13],[-174,-1432,-153,-1302,-109,-851,-19],[-198,-1432,-177,-1302,-113,-853,-60],[-196,-1432,-175,-1302,-118,-850,-1],[-164,-1432,-146,-1302,-96,-853,0],[-141,-1432,-114,-1302,-70,-860,4],[-106,-1443,-79,-1313,-81,-877,17]]],"Plate72/m-book":[[[13,-1558,10,-1418,12,-933,-19],[0,-1559,1,-1419,-9,-931,-30],[-2,-1559,-1,-1419,-11,-930,-23],[-13,-1558,-9,-1418,-14,-927,-3],[4,-1559,4,-1419,-6,-927,-12],[-2,-1559,-2,-1419,-4,-931,-37],[-2,-1558,-4,-1418,-4,-932,-38],[-9,-1545,-10,-1405,7,-916,-17],[-18,-1545,-18,-1405,-8,-917,17],[-13,-1545,-15,-1405,-10,-913,-11],[-22,-1546,-22,-1406,-26,-911,24],[-4,-1545,-7,-1405,0,-917,-26],[-2,-1545,-3,-1405,-6,-918,-23],[-2,-1545,-2,-1405,-7,-917,-15]],[[88,-1567,63,-1427,27,-949,14],[77,-1567,54,-1427,-9,-951,-2],[95,-1541,68,-1401,6,-936,49],[88,-1542,63,-1402,14,-943,31],[81,-1542,59,-1402,-3,-940,13],[83,-1554,61,-1414,2,-957,-8],[86,-1554,63,-1414,-2,-960,-1],[116,-1554,87,-1414,22,-948,18],[83,-1554,62,-1414,-11,-945,60],[83,-1541,63,-1401,13,-931,6],[88,-1540,66,-1400,12,-932,64],[77,-1554,57,-1414,-26,-948,21],[73,-1554,52,-1414,3,-957,-9],[86,-1554,61,-1414,8,-945,13]],[[61,-1504,41,-1364,-1,-928,46],[59,-1503,39,-1363,3,-925,6],[62,-1504,41,-1364,-3,-914,142],[51,-1505,33,-1365,-20,-917,-5],[62,-1500,43,-1360,20,-905,42],[60,-1500,43,-1360,30,-902,-22],[68,-1501,51,-1361,29,-900,-11],[57,-1500,46,-1360,35,-899,-20],[69,-1500,56,-1360,38,-896,-13],[58,-1504,49,-1364,33,-897,-42],[70,-1503,58,-1363,44,-900,-51],[67,-1500,53,-1360,30,-903,-39],[70,-1505,50,-1365,4,-915,-4],[64,-1498,44,-1358,-14,-922,-8]],[[38,-1522,25,-1382,-18,-896,-37],[42,-1535,27,-1395,-13,-878,27],[38,-1522,24,-1382,36,-878,-213],[38,-1535,24,-1395,46,-884,-258],[41,-1534,28,-1394,6,-868,-110],[53,-1534,39,-1394,25,-873,-227],[52,-1534,41,-1394,38,-886,-227],[43,-1509,37,-1369,25,-880,22],[66,-1498,56,-1358,23,-877,75],[64,-1509,55,-1369,5,-870,33],[76,-1497,65,-1357,35,-864,16],[74,-1497,60,-1357,45,-872,-51],[63,-1497,47,-1357,39,-854,-143],[40,-1510,27,-1370,-8,-883,-22]],[[5,-1468,4,-1328,-19,-841,118],[-3,-1507,-3,-1367,-8,-866,45],[3,-1506,1,-1366,36,-864,13],[-10,-1519,-8,-1379,8,-888,-41],[-1,-1506,-1,-1366,-9,-880,-14],[-19,-1519,-13,-1379,-18,-894,57],[-17,-1519,-11,-1379,-2,-887,12],[14,-1507,14,-1367,-11,-881,54],[13,-1506,14,-1366,-9,-879,42],[-1,-1506,4,-1366,0,-874,47],[-8,-1506,-1,-1366,-28,-884,72],[-14,-1493,-7,-1353,-55,-869,93],[8,-1493,8,-1353,-5,-857,54],[-10,-1506,-7,-1366,-10,-864,22]],[[-105,-1488,-75,-1348,-81,-914,-86],[-109,-1488,-78,-1348,-91,-915,98],[-120,-1500,-87,-1360,-116,-936,-40],[-129,-1487,-94,-1347,-69,-881,53],[-108,-1477,-78,-1337,-93,-871,85],[-97,-1487,-71,-1347,-106,-880,174],[-105,-1487,-77,-1347,-96,-879,134],[-99,-1499,-74,-1359,-78,-875,80],[-92,-1477,-69,-1337,-78,-868,68],[-110,-1454,-83,-1314,-71,-856,-28],[-103,-1465,-77,-1325,-60,-861,19],[-117,-1465,-87,-1325,-89,-868,162],[-127,-1498,-93,-1358,-95,-972,-73],[-108,-1489,-78,-1349,-90,-912,-10]],[[-108,-1526,-76,-1386,-11,-918,-268],[-119,-1525,-84,-1385,-11,-915,-202],[-128,-1515,-91,-1375,-22,-908,-198],[-132,-1515,-94,-1375,-39,-907,-181],[-142,-1504,-103,-1364,-59,-904,-211],[-130,-1514,-96,-1374,-55,-908,-114],[-140,-1504,-105,-1364,-72,-904,-132],[-140,-1514,-108,-1374,-50,-899,-176],[-155,-1514,-120,-1374,-52,-907,-142],[-136,-1503,-108,-1363,-48,-893,-58],[-138,-1493,-109,-1353,-37,-894,-133],[-151,-1492,-116,-1352,-51,-892,-102],[-145,-1493,-107,-1353,-39,-913,-146],[-127,-1503,-91,-1363,-21,-913,-222]],[[-109,-1572,-78,-1432,-46,-953,-47],[-111,-1560,-79,-1420,-49,-939,-72],[-104,-1570,-74,-1430,-39,-948,-56],[-107,-1559,-76,-1419,-37,-938,-74],[-122,-1548,-89,-1408,-59,-938,-54],[-115,-1560,-85,-1420,-55,-944,-71],[-119,-1560,-91,-1420,-44,-948,-48],[-117,-1526,-92,-1386,-58,-916,-40],[-130,-1516,-104,-1376,-56,-899,-30],[-156,-1516,-125,-1376,-67,-907,-44],[-145,-1526,-117,-1386,-65,-904,-29],[-142,-1526,-112,-1386,-70,-918,-46],[-117,-1515,-88,-1375,-49,-906,-67],[-132,-1537,-96,-1397,-70,-922,-33]]],"Plate72/w-book":[[[-13,-1445,-10,-1315,-8,-883,-33],[-4,-1456,-3,-1326,-18,-893,-27],[-22,-1456,-16,-1326,-22,-893,13],[-26,-1456,-19,-1326,-17,-891,6],[-18,-1457,-13,-1327,-20,-897,-1],[-22,-1457,-17,-1327,-15,-895,5],[-18,-1457,-15,-1327,-17,-891,-9],[-5,-1444,-7,-1314,-21,-880,-44],[-14,-1445,-15,-1315,-22,-879,-18],[-16,-1445,-17,-1315,-12,-887,-2],[-18,-1445,-18,-1315,-27,-881,-10],[-3,-1445,-6,-1315,-25,-881,-16],[-18,-1445,-15,-1315,-16,-887,1],[-4,-1445,-4,-1315,-16,-882,-20]],[[72,-1478,51,-1348,75,-912,-18],[72,-1478,51,-1348,62,-899,59],[74,-1468,52,-1338,24,-888,53],[84,-1468,60,-1338,47,-888,71],[80,-1479,58,-1349,49,-885,-54],[87,-1467,64,-1337,88,-901,-11],[80,-1479,59,-1349,83,-901,1],[62,-1456,46,-1326,21,-870,-52],[78,-1455,58,-1325,25,-867,-31],[84,-1455,63,-1325,42,-871,-33],[87,-1455,65,-1325,33,-868,-2],[76,-1455,56,-1325,19,-866,-18],[76,-1467,55,-1337,65,-889,27],[68,-1467,48,-1337,57,-887,112]],[[64,-1413,44,-1283,7,-870,-19,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[39,-1410,24,-1280,-2,-871,10,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[55,-1404,36,-1274,-1,-872,-36,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[49,-1399,31,-1269,4,-867,-76,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[70,-1407,49,-1277,24,-863,-20,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[67,-1407,48,-1277,28,-868,2,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[62,-1407,47,-1277,35,-855,-45,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[75,-1399,59,-1269,47,-853,-15,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[64,-1416,52,-1286,50,-864,-43,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[64,-1427,53,-1297,31,-871,52,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[81,-1419,66,-1289,29,-865,-6,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[57,-1410,46,-1280,42,-866,-64,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[65,-1407,47,-1277,5,-868,-48,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[61,-1404,42,-1274,6,-874,67,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]]],[[53,-1433,37,-1303,-9,-834,186],[47,-1434,32,-1304,-6,-819,50],[43,-1434,28,-1304,-2,-852,-52],[27,-1435,16,-1305,-8,-845,58],[27,-1446,18,-1316,-12,-870,147],[35,-1445,26,-1315,2,-866,173],[35,-1445,28,-1315,-9,-872,129],[77,-1409,62,-1279,29,-838,102],[81,-1409,67,-1279,34,-833,109],[73,-1409,62,-1279,47,-831,40],[75,-1421,63,-1291,30,-844,154],[71,-1421,58,-1291,26,-845,53],[79,-1421,59,-1291,30,-848,37],[73,-1421,52,-1291,37,-848,65]],[[-21,-1424,-16,-1294,-36,-822,15],[-16,-1423,-13,-1293,-31,-828,-25],[-18,-1436,-14,-1306,-18,-837,-27],[-16,-1435,-13,-1305,-12,-841,-46],[-16,-1435,-12,-1305,-26,-847,23],[-16,-1435,-12,-1305,-19,-839,0],[-21,-1436,-14,-1306,-29,-843,-19],[-15,-1412,-7,-1282,-11,-842,-3],[-17,-1423,-8,-1293,-14,-846,-53],[-16,-1423,-7,-1293,-15,-844,-27],[-8,-1423,-1,-1293,-13,-845,25],[-29,-1423,-18,-1293,-17,-847,-9],[-17,-1423,-11,-1293,-30,-850,-20],[-21,-1413,-15,-1283,-29,-856,-37]],[[3,-1422,5,-1292,45,-819,-46],[1,-1422,4,-1292,44,-816,32],[-53,-1412,-36,-1282,-15,-824,-108],[-71,-1422,-51,-1292,-20,-805,-102],[-48,-1412,-34,-1282,-11,-800,79],[-68,-1423,-49,-1293,-21,-813,10],[-63,-1432,-46,-1302,-47,-825,-62],[-52,-1401,-39,-1271,-40,-781,171],[-37,-1433,-28,-1303,-23,-836,-67],[-59,-1390,-44,-1260,-43,-774,81],[-57,-1401,-43,-1271,-44,-793,103],[-65,-1401,-48,-1271,-49,-817,96],[-71,-1401,-51,-1271,-21,-916,-10],[-61,-1422,-42,-1292,-38,-827,-12]],[[-90,-1458,-63,-1328,-39,-843,88],[-88,-1449,-61,-1319,-26,-839,-248],[-95,-1425,-67,-1295,-68,-841,32],[-93,-1436,-65,-1306,-51,-847,215],[-97,-1437,-69,-1307,-76,-859,-24],[-105,-1427,-77,-1297,-62,-839,-54],[-114,-1447,-85,-1317,-64,-844,12],[-123,-1415,-95,-1285,-73,-818,21],[-130,-1414,-102,-1284,-91,-831,59],[-147,-1414,-115,-1284,-108,-836,110],[-136,-1404,-107,-1274,-91,-836,110],[-129,-1414,-99,-1284,-79,-822,21],[-121,-1414,-89,-1284,-63,-816,-156],[-106,-1415,-76,-1285,-61,-819,-150]],[[-106,-1476,-76,-1346,-32,-873,-57],[-108,-1466,-77,-1336,-39,-875,-56],[-110,-1476,-78,-1346,-48,-877,-61],[-97,-1467,-68,-1337,-36,-876,-62],[-104,-1466,-75,-1336,-43,-867,-11],[-116,-1455,-86,-1325,-47,-856,-54],[-116,-1466,-89,-1336,-47,-867,-36],[-142,-1433,-111,-1303,-63,-838,-49],[-145,-1432,-115,-1302,-75,-839,-31],[-138,-1443,-110,-1313,-72,-851,-46],[-137,-1443,-109,-1313,-63,-855,-31],[-145,-1443,-114,-1313,-66,-850,-44],[-149,-1442,-112,-1312,-61,-849,-79],[-138,-1443,-101,-1313,-65,-856,-20]]],"Plate72/m-spell":[[[4,-1557,3,-1417,-2,-935,-40],[-7,-1568,-6,-1428,-14,-938,-49],[-9,-1568,-9,-1428,-27,-934,14],[-9,-1568,-12,-1428,-24,-951,-9],[-16,-1569,-19,-1429,-32,-957,-23],[-16,-1555,-18,-1415,-19,-935,-22],[-16,-1601,-15,-1461,-27,-919,-25],[41,-1601,33,-1461,-16,-926,32],[34,-1586,34,-1446,24,-914,-27],[32,-1530,36,-1390,47,-893,-64],[77,-1540,70,-1400,62,-901,-106],[21,-1529,25,-1389,44,-905,-81],[13,-1530,14,-1390,3,-922,-19],[4,-1543,4,-1403,-8,-936,16]],[[69,-1538,48,-1398,-11,-931,12],[75,-1538,50,-1398,-1,-941,-5],[50,-1539,27,-1399,-22,-929,58],[26,-1539,2,-1399,-47,-928,27],[10,-1553,-15,-1413,-68,-950,53],[10,-1551,-13,-1411,-71,-946,143],[30,-1551,13,-1411,-49,-938,105],[117,-1525,96,-1385,38,-916,26],[187,-1512,172,-1372,63,-882,-1],[229,-1499,214,-1359,105,-875,1],[227,-1499,211,-1359,110,-869,15],[217,-1500,194,-1360,96,-884,13],[182,-1512,149,-1372,77,-902,28],[128,-1539,95,-1399,46,-925,-47]],[[69,-1473,47,-1333,-20,-901,41],[33,-1474,17,-1334,-23,-897,73],[12,-1468,-3,-1328,-10,-887,33],[9,-1473,-13,-1333,24,-901,-15],[12,-1492,-15,-1352,21,-909,61,[[143,-1414,155,-1456,167,-1468,167,-1486,191,-1486,197,-1468,191,-1420,222,-1414,258,-1450,331,-1529,355,-1529,367,-1184,52,-1178,125,-1305,137,-1353]]],[16,-1486,-11,-1346,21,-898,19,[[60,-1292,90,-1335,114,-1347,138,-1365,162,-1401,187,-1443,211,-1510,205,-1643,338,-1649,362,-1177,72,-1177]]],[39,-1494,19,-1354,10,-908,50,[[126,-1365,156,-1401,175,-1408,199,-1443,229,-1504,271,-1613,368,-1607,392,-1256,205,-1244,138,-1316]]],[135,-1466,111,-1326,59,-875,66],[147,-1453,146,-1313,73,-862,69],[174,-1458,177,-1318,90,-856,16],[179,-1462,181,-1322,88,-863,57],[201,-1467,185,-1327,103,-875,39],[97,-1523,86,-1383,59,-917,15],[46,-1524,33,-1384,9,-922,60]],[[71,-1517,50,-1377,58,-912,-34],[71,-1504,49,-1364,55,-901,7],[58,-1518,37,-1378,27,-931,93],[48,-1556,26,-1416,17,-962,45],[28,-1531,9,-1391,-10,-931,28],[37,-1520,16,-1380,2,-925,86],[50,-1506,32,-1366,15,-918,91],[90,-1454,73,-1314,37,-884,71],[132,-1414,117,-1274,62,-833,133],[147,-1389,135,-1249,67,-825,87],[147,-1388,134,-1248,69,-821,128],[147,-1403,128,-1263,81,-839,92],[102,-1466,83,-1326,64,-869,93],[61,-1505,44,-1365,48,-896,-68]],[[-16,-1495,-12,-1355,-8,-905,-9],[-20,-1519,-14,-1379,-27,-918,48],[-9,-1532,-5,-1392,-14,-928,14],[2,-1532,7,-1392,-5,-929,33],[-3,-1532,4,-1392,7,-937,-24],[0,-1545,6,-1405,-3,-944,-14],[-45,-1533,-31,-1393,-17,-936,15],[-17,-1469,-15,-1329,-30,-884,17],[-35,-1415,-36,-1275,-50,-832,92],[-52,-1390,-52,-1250,-26,-806,77],[-48,-1403,-48,-1263,-37,-822,82],[-53,-1428,-49,-1288,-23,-837,58],[-26,-1456,-24,-1316,-32,-875,1],[-25,-1495,-19,-1355,-16,-901,20]],[[-42,-1520,-28,-1380,-24,-899,-4],[-54,-1530,-35,-1390,-16,-909,174],[-56,-1531,-32,-1391,-17,-908,61],[-21,-1542,1,-1402,4,-921,46],[-3,-1553,20,-1413,44,-932,7],[-12,-1552,11,-1412,46,-934,-91],[-23,-1542,-8,-1402,33,-925,-133],[-77,-1497,-66,-1357,4,-875,-120],[-164,-1432,-154,-1292,-56,-831,-98],[-168,-1442,-168,-1302,-27,-832,-145],[-181,-1432,-177,-1292,-60,-812,-84],[-144,-1443,-139,-1303,-50,-816,-156],[-120,-1486,-102,-1346,-65,-844,142],[-62,-1530,-46,-1390,-18,-896,48]],[[-76,-1544,-52,-1404,-24,-881,-54],[-57,-1544,-35,-1404,11,-877,-58],[-61,-1544,-34,-1404,18,-916,-150],[-43,-1544,-13,-1404,49,-941,-186],[-9,-1544,17,-1404,57,-939,-11],[-9,-1563,15,-1423,80,-932,-44],[-80,-1533,-49,-1393,56,-940,-25],[-131,-1512,-108,-1372,-61,-914,48],[-258,-1488,-229,-1348,-144,-867,-63],[-283,-1477,-259,-1337,-148,-862,-64],[-262,-1478,-243,-1338,-132,-877,-88],[-236,-1478,-212,-1338,-121,-864,-136],[-161,-1511,-134,-1371,-30,-875,-247],[-91,-1544,-66,-1404,-52,-879,-120]],[[-58,-1558,-40,-1418,8,-930,-113],[-109,-1558,-77,-1418,-30,-953,21],[-87,-1558,-59,-1418,-4,-940,-28],[-65,-1558,-39,-1418,30,-936,-119],[-22,-1558,-4,-1418,6,-930,-37],[-59,-1599,-33,-1459,10,-919,-72],[-60,-1596,-40,-1456,4,-904,-101],[-147,-1525,-115,-1385,-20,-939,-90],[-195,-1513,-164,-1373,-60,-914,-130],[-210,-1502,-182,-1362,-67,-910,-126],[-201,-1502,-175,-1362,-52,-906,-134],[-166,-1525,-142,-1385,-52,-920,-87],[-141,-1536,-112,-1396,-32,-928,-66],[-126,-1547,-93,-1407,-39,-934,-30]]],"Plate72/w-spell":[[[-1,-1458,-1,-1328,-27,-927,17],[-1,-1471,-2,-1341,-25,-923,-5],[1,-1471,-2,-1341,-30,-925,-2],[-6,-1472,-9,-1342,-39,-937,3],[-19,-1484,-20,-1354,-24,-936,28],[-36,-1484,-33,-1354,-35,-942,-2],[28,-1484,18,-1354,-32,-937,-12],[16,-1463,14,-1333,-11,-899,-36],[23,-1448,26,-1318,-8,-897,-2],[40,-1458,41,-1328,28,-887,-13],[55,-1457,53,-1327,32,-890,0],[18,-1444,22,-1314,-3,-898,-12],[3,-1458,7,-1328,-16,-905,5],[-1,-1458,0,-1328,-6,-912,-29]],[[90,-1468,64,-1338,37,-906,14],[79,-1457,54,-1327,26,-922,-53],[57,-1455,33,-1325,32,-927,-120],[26,-1457,4,-1327,-8,-902,58],[0,-1454,-21,-1324,-35,-905,119],[4,-1457,-16,-1327,-32,-906,93],[42,-1467,22,-1337,3,-900,81],[108,-1428,89,-1298,25,-871,135],[200,-1416,179,-1286,99,-851,128],[233,-1414,214,-1284,110,-855,138],[231,-1415,212,-1285,134,-851,131],[209,-1428,186,-1298,111,-863,99],[160,-1428,132,-1298,89,-865,91],[107,-1441,80,-1311,41,-888,55]],[[78,-1434,54,-1304,-2,-887,-107,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[66,-1431,43,-1301,-6,-886,-107,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[52,-1431,28,-1301,-24,-887,-173,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[34,-1434,8,-1304,0,-879,42,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[82,-1411,39,-1281,21,-867,46,[[174,-1252,179,-1280,174,-1325,196,-1365,213,-1365,213,-1325,253,-1325,304,-1382,349,-1399,389,-1387,377,-1184,213,-1048,55,-1088]],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[83,-1406,41,-1276,39,-874,-15,[[129,-1246,162,-1280,185,-1297,230,-1353,264,-1404,276,-1557,428,-1557,451,-1257,276,-1127,134,-1150]],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[68,-1394,41,-1264,41,-865,-15,[[148,-1280,177,-1319,199,-1331,222,-1348,256,-1393,261,-1478,211,-1574,431,-1591,431,-1246,244,-1139,137,-1223]],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[153,-1369,124,-1239,61,-820,129,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[209,-1352,190,-1222,101,-809,-76,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[259,-1349,238,-1219,111,-789,-49,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[264,-1361,242,-1231,127,-794,-5,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[287,-1381,247,-1251,144,-803,-69,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[139,-1443,116,-1313,89,-871,-146,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]],[95,-1437,70,-1307,15,-883,-145,[],[-339,-51,90,-85,192,51,141,170,23,175,-90,254,-141,367,-175,458,-334,481,-367,424]]],[[16,-1420,9,-1290,-47,-863,11],[53,-1422,35,-1292,-13,-873,6],[44,-1421,27,-1291,-18,-874,143],[23,-1421,8,-1291,11,-873,152],[-18,-1422,-25,-1292,-55,-865,77],[-28,-1420,-32,-1290,-47,-848,39],[10,-1421,2,-1291,5,-861,128],[51,-1395,43,-1265,21,-842,107],[96,-1357,89,-1227,25,-801,138],[128,-1344,119,-1214,51,-782,122],[132,-1342,122,-1212,48,-782,127],[111,-1356,100,-1226,62,-802,7],[55,-1370,47,-1240,1,-785,20],[40,-1395,28,-1265,24,-841,-23]],[[-13,-1442,-10,-1312,-21,-865,15],[-5,-1442,-3,-1312,-3,-862,13],[0,-1442,2,-1312,-7,-868,-14],[-5,-1455,1,-1325,-15,-879,8],[9,-1443,13,-1313,-1,-869,-26],[4,-1429,9,-1299,-10,-853,-8],[-5,-1430,-1,-1300,-4,-861,-32],[-28,-1417,-24,-1287,-32,-838,3],[-52,-1351,-48,-1221,-50,-782,-12],[-63,-1312,-59,-1182,-65,-758,0],[-78,-1325,-70,-1195,-67,-775,-35],[-59,-1313,-53,-1183,-51,-764,-24],[-45,-1364,-38,-1234,-39,-791,-11],[-28,-1416,-22,-1286,-29,-829,18]],[[-20,-1429,-11,-1299,22,-820,30],[-19,-1440,-9,-1310,14,-829,47],[-14,-1440,-1,-1310,31,-834,-50],[17,-1451,29,-1321,36,-857,16],[25,-1462,39,-1332,42,-861,97],[33,-1461,43,-1331,59,-852,-6],[15,-1461,20,-1331,48,-850,-73],[-84,-1418,-71,-1288,-20,-822,-27],[-168,-1362,-155,-1232,-75,-771,-48],[-183,-1329,-177,-1199,-68,-750,-102],[-180,-1340,-174,-1210,-93,-748,-59],[-163,-1362,-151,-1232,-71,-763,-82],[-109,-1406,-94,-1276,-41,-795,-18],[-63,-1450,-47,-1320,-24,-821,50]],[[-78,-1458,-53,-1328,-12,-831,-37],[-66,-1458,-43,-1328,-19,-843,-77],[-49,-1449,-26,-1319,12,-871,-94],[-40,-1458,-12,-1328,8,-870,-140],[-35,-1449,-4,-1319,36,-874,-4],[-24,-1448,3,-1318,40,-865,-37],[-60,-1448,-36,-1318,21,-867,15],[-142,-1437,-116,-1307,-51,-858,-51],[-203,-1413,-185,-1283,-103,-827,-17],[-220,-1403,-209,-1273,-110,-820,-55],[-249,-1402,-231,-1272,-126,-826,-66],[-215,-1403,-193,-1273,-90,-818,-87],[-141,-1436,-118,-1306,-47,-860,-183],[-79,-1469,-58,-1339,12,-884,-167]],[[-87,-1474,-62,-1344,-55,-895,94],[-73,-1473,-51,-1343,-52,-890,49],[-76,-1473,-51,-1343,-10,-896,-38],[-62,-1473,-37,-1343,-14,-904,-34],[-37,-1474,-16,-1344,-17,-904,-8],[-52,-1537,-29,-1407,-13,-903,-24],[-77,-1523,-53,-1393,-13,-885,-66],[-161,-1462,-125,-1332,-55,-873,-52],[-145,-1429,-126,-1299,-73,-835,-2],[-170,-1429,-151,-1299,-66,-836,-71],[-164,-1429,-146,-1299,-71,-829,-50],[-155,-1430,-133,-1300,-55,-840,-89],[-128,-1462,-102,-1332,-77,-872,21],[-93,-1463,-68,-1333,-73,-871,45]]],"Plate72/m-orb":[[[-21,-1557,-16,-1417,-27,-931,-14],[-17,-1557,-13,-1417,-28,-931,-19],[-9,-1557,-6,-1417,-35,-934,-5],[-11,-1557,-7,-1417,-35,-930,-6],[-1,-1546,0,-1406,-29,-930,-26],[-3,-1546,-3,-1406,-31,-929,-31],[-12,-1544,-11,-1404,-40,-922,-2],[-42,-1520,-35,-1380,-45,-904,10],[-40,-1520,-35,-1380,-48,-908,-21],[-36,-1508,-32,-1368,-51,-903,7],[-40,-1508,-35,-1368,-43,-904,-14],[-42,-1509,-36,-1369,-40,-904,-15],[-34,-1520,-27,-1380,-54,-913,21],[-36,-1508,-27,-1368,-47,-906,9]],[[105,-1548,75,-1408,18,-936,16],[107,-1574,77,-1434,23,-960,41],[106,-1574,77,-1434,8,-957,86],[116,-1586,86,-1446,20,-963,74],[101,-1585,77,-1445,-6,-967,54],[103,-1574,81,-1434,14,-954,16],[107,-1574,86,-1434,13,-953,12],[99,-1510,82,-1370,22,-927,-4],[127,-1511,103,-1371,18,-918,60],[111,-1535,92,-1395,17,-926,-30],[111,-1523,92,-1383,16,-924,41],[111,-1523,90,-1383,15,-936,8],[111,-1536,85,-1396,16,-952,-54],[118,-1538,86,-1398,23,-955,-31]],[[66,-1473,45,-1333,37,-885,76],[57,-1472,37,-1332,16,-890,89],[59,-1472,40,-1332,32,-882,-8],[66,-1469,47,-1329,59,-882,-21],[73,-1469,56,-1329,75,-877,-57],[67,-1474,56,-1334,67,-881,-62],[77,-1473,67,-1333,76,-875,-96],[75,-1470,70,-1330,71,-874,-41],[122,-1469,108,-1329,105,-862,-34],[104,-1468,95,-1328,69,-866,-58],[120,-1469,107,-1329,85,-864,-52],[109,-1468,94,-1328,57,-866,3],[68,-1469,54,-1329,27,-880,43],[64,-1470,45,-1330,5,-881,39]],[[59,-1496,40,-1356,4,-899,-123],[59,-1496,40,-1356,16,-894,-107],[61,-1496,43,-1356,2,-888,-119],[40,-1507,28,-1367,2,-896,-75],[77,-1507,59,-1367,54,-892,-96],[69,-1496,57,-1356,19,-892,20],[67,-1483,59,-1343,13,-874,24],[106,-1483,92,-1343,45,-881,78],[110,-1483,97,-1343,63,-879,11],[106,-1483,96,-1343,62,-880,-19],[111,-1483,99,-1343,49,-878,48],[110,-1484,94,-1344,55,-878,16],[79,-1483,63,-1343,48,-884,-100],[80,-1495,58,-1355,39,-892,-52]],[[23,-1483,17,-1343,21,-911,-2],[-6,-1470,-5,-1330,-4,-893,17],[10,-1470,7,-1330,12,-895,16],[10,-1470,7,-1330,14,-896,29],[8,-1469,6,-1329,25,-885,-7],[15,-1470,12,-1330,0,-896,25],[19,-1458,16,-1318,28,-880,2],[35,-1469,30,-1329,3,-891,80],[27,-1481,25,-1341,26,-901,57],[48,-1471,41,-1331,41,-900,34],[31,-1471,28,-1331,18,-897,42],[31,-1458,27,-1318,26,-888,38],[31,-1482,25,-1342,38,-898,-41],[22,-1470,17,-1330,14,-895,2]],[[-86,-1498,-61,-1358,-85,-878,196],[-93,-1487,-66,-1347,-86,-880,65],[-97,-1510,-70,-1370,-86,-903,141],[-93,-1499,-69,-1359,-73,-890,98],[-105,-1464,-80,-1324,-87,-859,27],[-108,-1464,-84,-1324,-83,-844,50],[-106,-1454,-85,-1314,-86,-847,-51],[-131,-1443,-105,-1303,-102,-838,-2],[-123,-1442,-101,-1302,-84,-839,6],[-127,-1442,-104,-1302,-80,-834,8],[-123,-1442,-101,-1302,-97,-833,87],[-127,-1453,-101,-1313,-96,-831,40],[-74,-1453,-57,-1313,-36,-830,85],[-80,-1464,-58,-1324,-74,-874,87]],[[-112,-1520,-79,-1380,-29,-894,-120],[-112,-1520,-79,-1380,-32,-896,-104],[-112,-1510,-80,-1370,-18,-893,-175],[-124,-1509,-90,-1369,-40,-889,-59],[-118,-1508,-90,-1368,-24,-891,-32],[-127,-1508,-101,-1368,-42,-882,-77],[-143,-1487,-117,-1347,-41,-867,-112],[-154,-1476,-129,-1336,-53,-865,-14],[-157,-1485,-134,-1345,-53,-873,-78],[-171,-1485,-146,-1345,-41,-861,-14],[-174,-1497,-148,-1357,-54,-877,-133],[-169,-1497,-139,-1357,-55,-874,-6],[-150,-1497,-116,-1357,-71,-899,-10],[-103,-1497,-74,-1357,4,-889,-68]],[[-98,-1557,-70,-1417,-37,-934,20],[-88,-1567,-62,-1427,-30,-933,7],[-109,-1556,-79,-1416,-39,-933,29],[-111,-1556,-81,-1416,-41,-922,7],[-134,-1545,-102,-1405,-66,-914,-5],[-115,-1522,-91,-1382,-34,-898,3],[-136,-1522,-110,-1382,-67,-905,22],[-163,-1523,-135,-1383,-92,-897,12],[-153,-1511,-129,-1371,-88,-886,-4],[-152,-1523,-130,-1383,-81,-889,-31],[-152,-1511,-130,-1371,-67,-882,29],[-148,-1521,-123,-1381,-66,-896,6],[-157,-1522,-121,-1382,-73,-909,-24],[-142,-1511,-104,-1371,-68,-907,-30]]],"Plate72/w-orb":[[[7,-1481,5,-1351,-4,-924,49],[5,-1482,4,-1352,-3,-925,25],[-2,-1481,-1,-1351,-12,-927,22],[5,-1481,4,-1351,-7,-926,1],[-4,-1481,-3,-1351,-3,-926,-21],[7,-1480,4,-1350,-7,-929,22],[7,-1481,3,-1351,-2,-921,6],[-14,-1455,-14,-1325,-14,-909,-39],[-21,-1455,-20,-1325,-20,-920,-24],[-6,-1444,-9,-1314,-10,-915,-5],[-23,-1443,-22,-1313,-17,-909,-13],[-21,-1443,-19,-1313,-26,-907,-13],[-14,-1443,-12,-1313,-21,-902,-29],[-12,-1444,-9,-1314,-22,-906,23]],[[72,-1473,50,-1343,72,-915,-120],[80,-1472,57,-1342,81,-919,-77],[80,-1472,58,-1342,78,-917,-93],[75,-1460,55,-1330,76,-921,-72],[79,-1460,61,-1330,65,-897,-37],[84,-1460,66,-1330,40,-898,-108],[80,-1472,65,-1342,45,-914,-68],[90,-1484,75,-1354,76,-935,-115],[90,-1472,76,-1342,68,-918,-2],[94,-1471,79,-1341,68,-931,-65],[90,-1471,76,-1341,63,-913,-53],[94,-1460,77,-1330,83,-921,-23],[86,-1460,65,-1330,84,-924,-49],[78,-1473,56,-1343,71,-920,-104]],[[51,-1415,33,-1285,6,-850,-9,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[43,-1421,27,-1291,5,-852,28,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[40,-1421,26,-1291,-2,-856,-75,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[39,-1418,27,-1288,8,-854,-24,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[62,-1410,48,-1280,20,-841,-102,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[68,-1407,56,-1277,26,-838,-85,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[62,-1410,56,-1280,18,-835,-10,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[62,-1399,60,-1269,14,-826,-73,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[55,-1376,56,-1246,3,-824,-38,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[62,-1376,63,-1246,23,-824,32,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[54,-1374,57,-1244,5,-822,34,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[30,-1376,35,-1246,-5,-823,19,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[42,-1418,35,-1288,-9,-849,-49,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[48,-1410,33,-1280,-7,-857,-1,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]]],[[63,-1428,44,-1298,-7,-835,121],[77,-1415,54,-1285,1,-835,129],[65,-1415,46,-1285,6,-839,48],[49,-1415,34,-1285,15,-841,56],[65,-1415,50,-1285,27,-833,-86],[53,-1403,44,-1273,19,-818,-11],[65,-1403,57,-1273,24,-827,53],[102,-1415,88,-1285,57,-832,48],[96,-1402,86,-1272,45,-831,-3],[108,-1403,97,-1273,51,-831,66],[105,-1402,94,-1272,62,-825,-48],[96,-1416,83,-1286,41,-850,11],[96,-1392,75,-1262,47,-838,6],[73,-1403,53,-1273,20,-856,102]],[[-6,-1407,-4,-1277,-7,-856,-10],[-6,-1407,-5,-1277,-7,-858,-28],[-6,-1407,-5,-1277,-14,-863,26],[-9,-1418,-8,-1288,-1,-859,-107],[5,-1417,3,-1287,-4,-874,63],[-6,-1417,-4,-1287,-18,-863,73],[-6,-1417,-2,-1287,-24,-860,91],[-9,-1392,-4,-1262,-29,-846,106],[-3,-1405,2,-1275,-12,-852,102],[-3,-1405,2,-1275,-22,-858,131],[-7,-1405,-1,-1275,-10,-845,6],[-3,-1405,1,-1275,-16,-858,126],[-12,-1405,-7,-1275,-14,-859,41],[-11,-1406,-8,-1276,-18,-857,102]],[[-55,-1409,-38,-1279,-14,-826,119],[-44,-1409,-30,-1279,-20,-816,-44],[-39,-1409,-27,-1279,-16,-822,108],[-55,-1409,-41,-1279,-14,-825,26],[-28,-1409,-22,-1279,9,-814,7],[-75,-1409,-60,-1279,-42,-813,8],[-77,-1409,-63,-1279,-52,-809,13],[-85,-1375,-71,-1245,-54,-779,-59],[-98,-1365,-81,-1235,-47,-767,-56],[-107,-1365,-88,-1235,-74,-766,32],[-105,-1365,-87,-1235,-56,-770,-63],[-75,-1365,-62,-1235,-32,-769,-13],[-33,-1387,-26,-1257,-6,-788,-66],[-48,-1398,-34,-1268,-13,-803,-8]],[[-82,-1442,-57,-1312,-26,-829,9],[-86,-1432,-59,-1302,-31,-835,36],[-86,-1430,-61,-1300,-37,-832,77],[-100,-1419,-73,-1289,-56,-814,40],[-75,-1430,-58,-1300,-80,-823,69],[-101,-1419,-81,-1289,-25,-811,33],[-109,-1419,-91,-1289,-43,-803,90],[-144,-1398,-121,-1268,-65,-820,5],[-144,-1396,-123,-1266,-74,-809,1],[-144,-1396,-125,-1266,-71,-804,43],[-155,-1397,-133,-1267,-64,-814,-1],[-151,-1407,-126,-1277,-62,-812,60],[-126,-1397,-98,-1267,-88,-817,-4],[-100,-1419,-73,-1289,-67,-830,16]],[[-70,-1464,-49,-1334,-10,-869,-45],[-85,-1464,-60,-1334,-17,-853,-2],[-95,-1453,-68,-1323,-34,-854,-39],[-95,-1464,-69,-1334,-37,-853,-27],[-89,-1464,-68,-1334,-24,-853,-48],[-95,-1452,-75,-1322,-33,-854,-28],[-93,-1454,-78,-1324,-39,-850,-59],[-138,-1453,-115,-1323,-75,-839,2],[-129,-1442,-110,-1312,-68,-838,-48],[-144,-1441,-123,-1311,-80,-836,-44],[-152,-1441,-129,-1311,-91,-838,-47],[-135,-1453,-112,-1323,-80,-843,-17],[-133,-1453,-103,-1323,-75,-847,-10],[-120,-1453,-88,-1323,-59,-851,-24]]],"Plate72/m-block":[[[0,-1578,0,-1438,-10,-927,-8],[36,-1565,28,-1425,-8,-926,-12],[24,-1538,20,-1398,-16,-899,30],[41,-1487,33,-1347,-22,-862,14],[21,-1462,16,-1322,-14,-842,33],[26,-1461,15,-1321,-6,-846,18],[9,-1461,-1,-1321,-12,-845,-14],[-11,-1463,-18,-1323,-33,-853,6],[-6,-1475,-16,-1335,-23,-862,-6],[-4,-1489,-10,-1349,-23,-868,2],[-4,-1500,-11,-1360,-6,-868,-10],[-11,-1476,-17,-1336,-16,-862,-13],[5,-1502,-1,-1362,-6,-873,19],[15,-1513,11,-1373,7,-886,-11]],[[98,-1573,70,-1433,2,-952,39],[124,-1560,89,-1420,15,-941,21],[111,-1532,78,-1392,-2,-915,39],[118,-1506,83,-1366,1,-894,18],[129,-1492,95,-1352,15,-884,24],[131,-1479,103,-1339,10,-875,-4],[129,-1467,107,-1327,-5,-868,54],[136,-1492,116,-1352,31,-887,-7],[138,-1492,120,-1352,26,-893,80],[142,-1506,115,-1366,43,-909,-16],[129,-1505,106,-1365,32,-921,28],[136,-1506,114,-1366,28,-920,-46],[140,-1532,109,-1392,37,-939,12],[120,-1533,87,-1393,34,-949,-15]],[[90,-1506,62,-1366,20,-908,42],[76,-1497,50,-1357,3,-893,60],[88,-1466,57,-1326,24,-854,67],[69,-1434,43,-1294,33,-829,38],[91,-1390,67,-1250,26,-795,49],[118,-1382,99,-1242,62,-784,25],[139,-1383,126,-1243,64,-791,35],[155,-1369,146,-1229,73,-789,32],[184,-1413,172,-1273,105,-822,9],[158,-1428,137,-1288,103,-844,-13],[166,-1428,146,-1288,101,-844,27],[163,-1420,148,-1280,88,-837,34],[124,-1473,103,-1333,50,-875,90],[97,-1478,69,-1338,14,-898,84]],[[58,-1495,40,-1355,6,-871,10],[85,-1495,59,-1355,7,-869,46],[60,-1456,37,-1316,6,-832,-4],[61,-1431,38,-1291,2,-807,68],[80,-1394,59,-1254,40,-788,53],[104,-1392,88,-1252,41,-786,36],[148,-1393,131,-1253,91,-779,-18],[161,-1430,149,-1290,115,-805,47],[159,-1432,151,-1292,102,-806,56],[129,-1456,115,-1316,62,-833,66],[131,-1456,119,-1316,75,-836,41],[136,-1443,127,-1303,66,-835,28],[122,-1469,101,-1329,40,-848,74],[86,-1507,62,-1367,11,-898,8]],[[-37,-1496,-27,-1356,-30,-900,24],[-43,-1496,-33,-1356,-42,-894,12],[-32,-1471,-26,-1331,-24,-873,11],[-34,-1458,-28,-1318,-7,-859,27],[-32,-1406,-24,-1266,-18,-820,18],[2,-1407,5,-1267,1,-809,29],[-2,-1407,6,-1267,19,-808,-10],[17,-1432,22,-1292,30,-832,0],[25,-1420,30,-1280,29,-820,-8],[6,-1458,11,-1318,14,-862,24],[6,-1445,12,-1305,30,-863,-14],[16,-1445,21,-1305,25,-867,-49],[27,-1459,24,-1319,17,-869,11],[-22,-1509,-16,-1369,-1,-932,-22]],[[-61,-1479,-43,-1339,-35,-861,-17],[-75,-1479,-52,-1339,-33,-857,-84],[-66,-1480,-44,-1340,-13,-852,-75],[-56,-1458,-37,-1318,-7,-833,-74],[-65,-1402,-48,-1262,-31,-774,-51],[-89,-1370,-71,-1230,-35,-740,-97],[-80,-1370,-70,-1230,-28,-745,-85],[-103,-1380,-91,-1240,-26,-759,-179],[-110,-1370,-99,-1230,-41,-736,-154],[-94,-1393,-79,-1253,-27,-780,-164],[-80,-1392,-69,-1252,-8,-777,-119],[-80,-1370,-72,-1230,-6,-754,-120],[-87,-1392,-69,-1252,-32,-784,-78],[-72,-1415,-52,-1275,-27,-809,-85]],[[-92,-1512,-64,-1372,14,-894,-92],[-83,-1512,-56,-1372,25,-869,-81],[-70,-1481,-43,-1341,40,-854,-138],[-101,-1458,-67,-1318,6,-827,-117],[-136,-1413,-101,-1273,-21,-800,-136],[-154,-1393,-126,-1253,-17,-773,-145],[-160,-1391,-142,-1251,-37,-775,-71],[-167,-1413,-155,-1273,-24,-797,-144],[-182,-1413,-170,-1273,-44,-799,-183],[-157,-1490,-136,-1350,-50,-858,-138],[-158,-1435,-140,-1295,-46,-834,-106],[-170,-1424,-153,-1284,-35,-806,-149],[-149,-1448,-121,-1308,-38,-851,-132],[-63,-1490,-44,-1350,31,-889,-88]],[[-92,-1564,-65,-1424,-18,-898,-39],[-86,-1553,-59,-1413,-24,-883,-13],[-89,-1530,-59,-1390,0,-843,-29],[-89,-1485,-59,-1345,-11,-813,-40],[-120,-1463,-89,-1323,-29,-803,-50],[-143,-1451,-117,-1311,-56,-792,-54],[-155,-1439,-136,-1299,-63,-774,-40],[-198,-1462,-177,-1322,-101,-813,-36],[-193,-1451,-177,-1311,-104,-816,-47],[-187,-1473,-158,-1333,-96,-841,-68],[-185,-1474,-159,-1334,-108,-841,-51],[-194,-1473,-171,-1333,-99,-838,-78],[-154,-1496,-125,-1356,-77,-876,-51],[-122,-1519,-89,-1379,-45,-898,-53]]],"Plate72/w-block":[[[58,-1491,43,-1361,10,-899,26],[57,-1464,43,-1334,7,-874,-5],[51,-1452,40,-1322,-6,-863,8],[24,-1439,20,-1309,-22,-832,22],[26,-1452,19,-1322,-27,-858,20],[14,-1426,7,-1296,-31,-832,40],[-4,-1426,-10,-1296,-38,-833,19],[-22,-1427,-26,-1297,-60,-841,4],[-14,-1427,-21,-1297,-38,-843,19],[-13,-1427,-16,-1297,-36,-845,11],[-22,-1427,-24,-1297,-50,-842,0],[-18,-1427,-22,-1297,-40,-840,6],[-18,-1427,-17,-1297,-40,-848,25],[-7,-1427,-6,-1297,-35,-854,25]],[[112,-1476,80,-1346,75,-909,-62],[86,-1463,60,-1333,53,-896,-85],[107,-1451,75,-1321,65,-889,-25],[100,-1449,71,-1319,51,-868,-84],[113,-1423,84,-1293,65,-851,-50],[100,-1423,80,-1293,72,-855,-98],[126,-1386,104,-1256,92,-830,-39],[143,-1424,121,-1294,83,-856,-100],[143,-1424,122,-1294,110,-860,-38],[137,-1424,110,-1294,108,-868,-34],[144,-1424,117,-1294,86,-851,-52],[135,-1425,113,-1295,97,-866,-57],[129,-1424,100,-1294,106,-868,-60],[122,-1425,89,-1295,99,-889,-27]],[[50,-1433,33,-1303,-11,-887,48,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[35,-1411,20,-1281,-11,-862,47,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[22,-1375,8,-1245,-15,-816,63,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[28,-1343,13,-1213,-11,-792,59,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[61,-1324,45,-1194,-17,-752,126,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[123,-1311,102,-1181,29,-747,120,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[151,-1308,134,-1178,33,-754,20,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[195,-1308,174,-1178,67,-763,155,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[212,-1320,191,-1190,87,-771,130,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[149,-1350,129,-1220,32,-818,32,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[157,-1346,138,-1216,61,-807,135,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[185,-1337,163,-1207,59,-805,30,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[120,-1378,99,-1248,39,-848,93,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]],[77,-1411,55,-1281,-13,-875,99,[],[-387,-58,103,-97,219,58,161,193,26,200,-103,290,-161,419,-200,522,-380,548,-419,483]]],[[44,-1428,30,-1298,-42,-841,98],[51,-1415,33,-1285,-25,-827,71],[53,-1414,32,-1284,-20,-811,7],[55,-1377,34,-1247,-25,-786,141],[59,-1353,44,-1223,-21,-757,23],[72,-1329,63,-1199,-16,-748,53],[86,-1328,84,-1198,7,-737,-16],[107,-1348,107,-1218,24,-756,94],[107,-1338,110,-1208,25,-754,59],[90,-1368,84,-1238,15,-779,80],[77,-1368,77,-1238,10,-777,34],[94,-1356,94,-1226,19,-773,-6],[93,-1371,79,-1241,35,-781,-61],[65,-1384,47,-1254,6,-795,20]],[[2,-1431,2,-1301,2,-861,-57],[-5,-1419,-5,-1289,-4,-834,-47],[-9,-1407,-8,-1277,-13,-806,-24],[-1,-1385,-3,-1255,12,-808,-66],[-1,-1352,-1,-1222,4,-779,-61],[-1,-1329,3,-1199,6,-758,-41],[10,-1329,14,-1199,22,-765,-87],[28,-1340,31,-1210,48,-778,-70],[28,-1340,32,-1210,43,-773,-11],[21,-1375,22,-1245,27,-815,-100],[21,-1362,23,-1232,23,-794,-25],[28,-1352,30,-1222,28,-785,-70],[12,-1374,13,-1244,15,-798,-72],[4,-1419,4,-1289,16,-845,-24]],[[-75,-1421,-53,-1291,-46,-820,59],[-60,-1410,-41,-1280,-15,-799,-13],[-80,-1388,-55,-1258,-23,-784,-40],[-69,-1376,-47,-1246,13,-765,-119],[-71,-1321,-52,-1191,16,-726,-140],[-64,-1309,-52,-1179,10,-719,-84],[-73,-1277,-64,-1147,-2,-694,-111],[-112,-1288,-97,-1158,-56,-737,-102],[-88,-1310,-81,-1180,-27,-752,-103],[-115,-1355,-94,-1225,-64,-769,-140],[-106,-1365,-89,-1235,-20,-776,-177],[-86,-1343,-76,-1213,3,-767,-178],[-60,-1377,-48,-1247,-15,-792,-102],[-73,-1432,-52,-1302,-21,-851,-134]],[[-94,-1452,-66,-1322,-66,-871,44],[-59,-1419,-38,-1289,8,-823,5],[-81,-1406,-52,-1276,-10,-792,29],[-83,-1384,-54,-1254,-5,-770,38],[-81,-1339,-60,-1209,-16,-739,21],[-134,-1305,-110,-1175,-48,-708,29],[-181,-1317,-156,-1187,-87,-724,-36],[-213,-1339,-188,-1209,-88,-755,14],[-239,-1339,-211,-1209,-121,-747,56],[-186,-1372,-157,-1242,-95,-779,42],[-187,-1383,-160,-1253,-108,-796,50],[-203,-1362,-177,-1232,-99,-784,22],[-134,-1395,-109,-1265,-53,-814,16],[-78,-1419,-55,-1289,-22,-852,86]],[[-108,-1452,-78,-1322,-25,-852,-36],[-89,-1451,-62,-1321,-24,-841,-53],[-97,-1418,-66,-1288,-4,-816,-79],[-84,-1395,-56,-1265,-4,-779,-17],[-96,-1372,-71,-1242,-20,-753,-20],[-133,-1362,-109,-1232,-43,-745,-57],[-167,-1362,-145,-1232,-61,-751,-39],[-193,-1394,-171,-1264,-84,-773,-31],[-198,-1406,-178,-1276,-89,-801,-37],[-165,-1417,-141,-1287,-66,-834,-28],[-174,-1418,-150,-1288,-74,-829,-23],[-195,-1417,-170,-1287,-88,-830,-32],[-144,-1441,-117,-1311,-50,-853,-67],[-106,-1474,-78,-1344,-23,-866,-48]]],"Plate72/m-jab":[[[1,-1574,1,-1434,-19,-948,31],[-8,-1575,-7,-1435,-25,-945,56],[-3,-1548,-6,-1408,-28,-925,11],[-23,-1535,-24,-1395,-47,-922,34],[-18,-1548,-21,-1408,-35,-917,18],[1,-1548,-1,-1408,-23,-919,5],[6,-1574,8,-1434,6,-931,3],[22,-1561,25,-1421,31,-934,10],[22,-1561,29,-1421,41,-929,-28],[26,-1550,31,-1410,49,-929,3],[30,-1550,30,-1410,22,-928,7],[19,-1548,18,-1408,7,-928,-14],[15,-1561,13,-1421,-14,-929,-10],[16,-1561,13,-1421,-15,-951,25]],[[110,-1560,79,-1420,21,-932,15],[94,-1547,64,-1407,13,-915,-22],[57,-1521,28,-1381,-19,-901,-14],[37,-1534,6,-1394,-21,-889,11],[28,-1522,-2,-1382,-47,-889,2],[73,-1534,49,-1394,4,-901,-51],[130,-1521,109,-1381,46,-889,-35],[237,-1508,209,-1368,127,-890,16],[264,-1508,240,-1368,133,-891,-7],[216,-1521,199,-1381,99,-890,-41],[206,-1508,179,-1368,105,-893,-24],[154,-1521,127,-1381,57,-901,22],[160,-1521,124,-1381,71,-904,-12],[134,-1521,99,-1381,65,-901,-39]],[[70,-1505,47,-1365,24,-908,-90,[[247,-1515,360,-1515,347,-1227,-53,-1202,-15,-1283,41,-1321,91,-1333,153,-1340,210,-1321,228,-1421,247,-1440]]],[28,-1505,12,-1365,26,-903,-127,[[205,-1515,318,-1515,305,-1227,-95,-1202,-58,-1283,-1,-1321,49,-1333,111,-1340,167,-1321,186,-1421,205,-1440]]],[23,-1494,1,-1354,1,-892,-74,[[201,-1505,314,-1505,301,-1217,-99,-1192,-62,-1273,-5,-1311,45,-1324,107,-1330,163,-1311,182,-1411,201,-1430]]],[17,-1489,-11,-1349,-4,-884,-53,[[193,-1501,306,-1501,293,-1214,-107,-1189,-70,-1270,-13,-1308,37,-1320,99,-1326,155,-1308,174,-1408,193,-1427]]],[36,-1460,2,-1320,-4,-855,2,[[214,-1472,326,-1472,314,-1185,-87,-1160,-49,-1241,7,-1278,57,-1291,120,-1297,176,-1278,195,-1379,214,-1397]]],[68,-1471,44,-1331,-4,-865,50,[[247,-1481,359,-1481,347,-1194,-54,-1169,-16,-1250,40,-1288,91,-1300,153,-1306,209,-1288,228,-1388,247,-1407]]],[58,-1466,56,-1326,-9,-864,0,[[237,-1459,343,-1465,337,-1152,0,-1152,24,-1258,81,-1296,137,-1309,193,-1296,212,-1315,218,-1384,237,-1403]]],[137,-1471,137,-1331,26,-853,92,[[314,-1463,420,-1463,420,-1220,45,-1213,88,-1269,170,-1307,214,-1313,282,-1307,301,-1395,314,-1413]]],[174,-1447,178,-1307,72,-846,145,[[338,-1451,445,-1451,445,-1176,76,-1176,113,-1250,188,-1301,244,-1313,307,-1313,326,-1376,351,-1388]]],[148,-1451,153,-1311,49,-856,108,[[314,-1453,420,-1453,420,-1178,51,-1178,89,-1253,170,-1304,226,-1316,288,-1316,307,-1379,326,-1391]]],[123,-1457,119,-1317,47,-867,64,[[294,-1465,394,-1459,394,-1184,25,-1184,81,-1253,144,-1297,219,-1309,268,-1297,281,-1384,300,-1397]]],[119,-1457,102,-1317,39,-874,56,[[296,-1472,409,-1472,396,-1185,-4,-1160,34,-1241,90,-1278,140,-1291,203,-1297,259,-1278,278,-1379,296,-1397]]],[55,-1512,45,-1372,28,-900,-25,[[234,-1524,347,-1524,334,-1237,-66,-1212,-28,-1293,28,-1330,78,-1343,140,-1349,196,-1330,215,-1431,234,-1449]]],[80,-1512,58,-1372,32,-895,30,[[260,-1525,373,-1525,360,-1237,-40,-1212,-2,-1293,54,-1331,104,-1344,167,-1350,223,-1331,242,-1431,260,-1450]]]],[[37,-1499,25,-1359,10,-909,71],[97,-1513,67,-1373,78,-931,51],[43,-1486,23,-1346,17,-891,43],[69,-1500,39,-1360,32,-912,38],[14,-1473,-3,-1333,-11,-875,66],[26,-1473,16,-1333,-15,-875,43],[97,-1460,80,-1320,48,-868,69],[172,-1435,147,-1295,96,-850,51],[184,-1448,163,-1308,70,-869,130],[116,-1436,109,-1296,44,-872,18],[146,-1435,123,-1295,88,-861,117],[121,-1449,96,-1309,90,-867,154],[50,-1486,39,-1346,13,-897,65],[110,-1448,80,-1308,71,-875,97]],[[-29,-1497,-22,-1357,-20,-886,-1],[-22,-1507,-16,-1367,-18,-890,45],[-6,-1497,-1,-1357,4,-887,-17],[-9,-1485,0,-1345,17,-875,53],[12,-1496,16,-1356,16,-885,36],[-6,-1475,-3,-1335,8,-873,7],[-14,-1484,-14,-1344,-3,-875,-19],[-50,-1451,-47,-1311,-61,-875,110],[-56,-1429,-54,-1289,-55,-853,70],[-50,-1430,-49,-1290,-37,-852,19],[-39,-1441,-37,-1301,-47,-879,93],[-28,-1462,-25,-1322,-33,-882,1],[-16,-1474,-14,-1334,-24,-888,30],[-6,-1497,-5,-1357,-11,-912,8]],[[-82,-1521,-58,-1381,-30,-857,-69],[-62,-1511,-39,-1371,-21,-846,-34],[-33,-1499,-10,-1359,8,-838,-44],[-27,-1520,1,-1380,5,-852,-43],[11,-1499,31,-1359,46,-836,-15],[-33,-1489,-19,-1349,4,-835,-29],[-102,-1477,-89,-1337,-42,-825,-65],[-175,-1456,-162,-1316,-78,-819,-88],[-219,-1445,-206,-1305,-116,-820,-118],[-211,-1455,-196,-1315,-99,-825,-123],[-178,-1456,-158,-1316,-74,-826,-100],[-111,-1467,-95,-1327,-48,-835,-92],[-72,-1488,-58,-1348,-6,-855,-77],[-75,-1499,-55,-1359,-21,-847,-58]],[[-99,-1546,-70,-1406,-52,-901,-58],[-99,-1535,-65,-1395,-43,-894,-97],[-84,-1514,-46,-1374,-33,-886,-95],[-75,-1501,-32,-1361,-31,-870,-47],[-48,-1501,-10,-1361,-2,-868,-83],[-87,-1501,-58,-1361,-21,-871,-76],[-148,-1491,-124,-1351,-75,-871,-76],[-245,-1513,-218,-1373,-125,-878,-96],[-307,-1501,-277,-1361,-189,-879,-108],[-288,-1501,-258,-1361,-160,-875,-99],[-218,-1513,-190,-1373,-113,-899,-105],[-170,-1514,-140,-1374,-68,-900,-114],[-118,-1524,-92,-1384,-39,-914,-82],[-123,-1514,-90,-1374,-53,-912,-81]],[[-94,-1565,-67,-1425,11,-950,-110],[-91,-1553,-63,-1413,6,-941,-102],[-80,-1541,-51,-1401,12,-922,-143],[-97,-1507,-60,-1367,-4,-895,-130],[-35,-1506,-13,-1366,44,-893,-110],[-103,-1508,-74,-1368,-6,-901,-141],[-146,-1508,-116,-1368,-17,-912,-206],[-178,-1529,-152,-1389,-48,-936,-144],[-244,-1496,-208,-1356,-77,-907,-162],[-225,-1496,-191,-1356,-72,-916,-162],[-199,-1518,-163,-1378,-73,-919,-160],[-169,-1507,-132,-1367,-39,-915,-124],[-135,-1508,-102,-1368,-16,-925,-145],[-138,-1518,-102,-1378,-26,-934,-165]]],"Plate72/w-jab":[[[9,-1479,7,-1349,-18,-907,33],[-11,-1467,-9,-1337,-51,-902,-14],[-15,-1466,-15,-1336,-29,-892,0],[-9,-1478,-12,-1348,-36,-889,-36],[-31,-1478,-29,-1348,-53,-901,19],[-17,-1467,-15,-1337,-29,-902,6],[9,-1479,10,-1349,11,-908,16],[35,-1466,35,-1336,9,-894,-13],[70,-1454,64,-1324,47,-893,-15],[48,-1454,46,-1324,30,-890,-9],[41,-1453,38,-1323,3,-888,14],[20,-1453,19,-1323,-6,-887,-13],[11,-1454,10,-1324,-18,-887,23],[5,-1453,4,-1323,-32,-892,23]],[[93,-1476,67,-1346,1,-897,77],[82,-1464,55,-1334,-4,-888,51],[67,-1463,37,-1333,-25,-882,58],[57,-1450,22,-1320,-42,-868,34],[37,-1438,6,-1308,-52,-854,11],[63,-1450,42,-1320,-22,-871,42],[108,-1438,92,-1308,8,-863,68],[203,-1427,181,-1297,72,-871,132],[207,-1451,195,-1321,104,-874,60],[209,-1427,192,-1297,95,-872,90],[171,-1438,151,-1308,82,-867,51],[130,-1438,108,-1308,30,-872,66],[126,-1438,98,-1308,28,-873,53],[100,-1438,74,-1308,20,-864,53]],[[59,-1433,39,-1303,26,-857,-4,[[209,-1374,198,-1356,203,-1338,192,-1326,192,-1308,174,-1290,174,-1213,370,-1189,370,-1499,209,-1499]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[61,-1415,37,-1285,12,-842,-25,[[209,-1362,203,-1338,203,-1320,192,-1308,192,-1290,174,-1279,174,-1207,370,-1172,370,-1481,209,-1481]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[24,-1409,2,-1279,-3,-847,8,[[174,-1356,162,-1344,162,-1314,156,-1302,156,-1285,138,-1273,138,-1201,334,-1166,334,-1475,174,-1475]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[-4,-1373,-26,-1243,-30,-825,-61,[[147,-1320,135,-1308,135,-1279,123,-1267,123,-1249,111,-1237,111,-1166,308,-1130,308,-1439,147,-1439]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[12,-1379,-14,-1249,-13,-822,-18,[[162,-1326,150,-1314,150,-1285,138,-1273,138,-1255,126,-1243,126,-1172,322,-1136,322,-1445,162,-1445]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[44,-1376,27,-1246,10,-821,-43,[[195,-1326,183,-1308,183,-1279,177,-1267,177,-1249,159,-1237,159,-1154,355,-1130,355,-1439,195,-1439]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[122,-1359,104,-1229,46,-814,1,[[272,-1308,260,-1290,260,-1261,248,-1249,248,-1231,224,-1225,224,-1148,432,-1112,432,-1421,272,-1421]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[134,-1337,132,-1207,26,-784,31,[[278,-1344,272,-1308,272,-1285,266,-1273,266,-1249,260,-1237,260,-1213,242,-1207,242,-1112,444,-1094,444,-1403,284,-1403]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[222,-1379,211,-1249,93,-836,76,[[367,-1386,361,-1350,367,-1326,355,-1314,355,-1290,349,-1279,349,-1255,331,-1249,331,-1154,534,-1136,534,-1445,373,-1445]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[192,-1376,183,-1246,71,-835,37,[[334,-1380,328,-1344,334,-1320,322,-1308,322,-1285,316,-1273,316,-1249,299,-1243,299,-1148,501,-1130,501,-1439,340,-1439]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[152,-1385,139,-1255,44,-840,-7,[[296,-1392,290,-1356,296,-1332,284,-1320,284,-1296,278,-1285,278,-1261,260,-1255,260,-1160,462,-1142,462,-1451,302,-1451]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[161,-1391,132,-1261,62,-844,54,[[305,-1398,299,-1362,305,-1338,293,-1326,293,-1302,287,-1290,287,-1267,269,-1261,269,-1166,471,-1148,471,-1457,311,-1457]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[101,-1397,79,-1267,54,-855,3,[[251,-1350,239,-1332,239,-1302,227,-1290,227,-1273,215,-1261,215,-1177,412,-1154,412,-1463,251,-1463]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]],[95,-1391,69,-1261,51,-860,-4,[[245,-1350,233,-1326,233,-1296,221,-1285,221,-1267,209,-1255,209,-1172,406,-1148,406,-1457,245,-1457]],[-357,-54,95,-89,202,54,149,178,24,184,-95,268,-149,387,-184,482,-351,506,-387,446]]],[[43,-1430,29,-1300,29,-859,9],[30,-1409,18,-1279,8,-840,-9],[11,-1398,0,-1268,12,-848,-21],[23,-1397,5,-1267,-6,-832,64],[21,-1397,4,-1267,9,-825,-45],[27,-1377,17,-1247,-14,-818,67],[35,-1376,32,-1246,-5,-824,81],[82,-1398,78,-1268,37,-831,13],[119,-1375,112,-1245,48,-807,69],[119,-1376,109,-1246,48,-824,81],[91,-1397,81,-1267,38,-833,37],[66,-1398,55,-1268,9,-829,66],[48,-1397,37,-1267,12,-830,114],[38,-1408,27,-1278,15,-845,64]],[[-17,-1454,-13,-1324,-2,-889,8],[-11,-1431,-7,-1301,-5,-866,43],[-2,-1420,2,-1290,19,-850,10],[2,-1411,7,-1281,17,-853,-4],[12,-1421,16,-1291,25,-859,29],[1,-1419,2,-1289,-1,-844,65],[-22,-1409,-20,-1279,-15,-840,44],[-58,-1377,-52,-1247,-53,-836,44],[-67,-1366,-62,-1236,-48,-828,-4],[-64,-1377,-58,-1247,-50,-828,33],[-33,-1377,-32,-1247,-31,-837,79],[-28,-1388,-25,-1258,-27,-833,33],[-37,-1388,-29,-1258,-24,-831,58],[-23,-1421,-18,-1291,1,-865,6]],[[1,-1432,4,-1302,35,-825,-29],[-9,-1421,0,-1291,20,-828,14],[7,-1432,19,-1302,37,-826,-29],[24,-1431,38,-1301,39,-827,16],[26,-1409,41,-1279,50,-810,2],[-11,-1409,-3,-1279,14,-813,1],[-66,-1398,-60,-1268,-10,-797,-57],[-147,-1377,-139,-1247,-69,-795,-47],[-164,-1376,-163,-1246,-80,-806,-30],[-164,-1376,-158,-1246,-97,-803,-3],[-138,-1377,-126,-1247,-68,-796,-24],[-77,-1399,-68,-1269,-32,-818,-48],[-56,-1399,-46,-1269,-12,-809,-70],[-58,-1399,-42,-1269,-21,-818,-14]],[[-95,-1459,-67,-1329,-34,-894,-34],[-65,-1459,-41,-1329,-9,-903,48],[-59,-1425,-29,-1295,-7,-880,34],[-43,-1425,-10,-1295,17,-867,13],[-31,-1425,1,-1295,12,-864,-124],[-56,-1426,-35,-1296,-10,-870,-30],[-119,-1425,-101,-1295,-43,-871,63],[-218,-1436,-196,-1306,-110,-872,50],[-256,-1425,-237,-1295,-127,-861,23],[-261,-1415,-235,-1285,-142,-856,55],[-216,-1447,-188,-1317,-101,-873,36],[-150,-1448,-124,-1318,-75,-889,-2],[-120,-1447,-93,-1317,-45,-877,18],[-105,-1459,-76,-1329,-51,-908,76]],[[-94,-1468,-67,-1338,-27,-879,104],[-73,-1467,-50,-1337,-15,-874,78],[-69,-1478,-43,-1348,-4,-875,73],[-56,-1457,-30,-1327,-2,-868,71],[-54,-1456,-28,-1326,9,-871,100],[-60,-1467,-42,-1337,12,-884,73],[-104,-1467,-84,-1337,-29,-877,40],[-158,-1467,-135,-1337,-60,-873,71],[-173,-1444,-153,-1314,-75,-871,51],[-160,-1456,-140,-1326,-65,-870,49],[-148,-1455,-124,-1325,-66,-873,73],[-138,-1467,-109,-1337,-61,-875,130],[-106,-1456,-80,-1326,-33,-876,0],[-100,-1467,-73,-1337,-31,-879,89]]],"Plate72/m-cross":[[[-6,-1577,-4,-1437,-21,-928,-6],[-19,-1578,-15,-1438,-22,-924,-17],[-34,-1540,-30,-1400,-34,-912,-5],[-42,-1538,-38,-1398,-48,-903,21],[-42,-1527,-39,-1387,-31,-897,-23],[-21,-1538,-17,-1398,-21,-901,-25],[-14,-1551,-7,-1411,-10,-908,-22],[20,-1538,24,-1398,9,-894,-26],[30,-1539,35,-1399,23,-895,-12],[17,-1539,24,-1399,18,-901,-24],[14,-1538,18,-1398,2,-908,0],[1,-1539,5,-1399,1,-916,2],[-8,-1539,-4,-1399,-12,-921,-4],[-10,-1540,-7,-1400,-21,-925,-1]],[[93,-1543,66,-1403,8,-931,41],[87,-1544,58,-1404,-4,-928,25],[50,-1517,22,-1377,-27,-905,40],[21,-1506,-6,-1366,-56,-892,29],[30,-1504,0,-1364,-59,-883,2],[74,-1506,52,-1366,-28,-893,44],[160,-1506,137,-1366,42,-895,106],[253,-1504,229,-1364,98,-906,150],[275,-1505,259,-1365,130,-891,126],[243,-1504,229,-1364,96,-892,147],[201,-1504,182,-1364,89,-899,150],[151,-1505,129,-1365,54,-902,87],[116,-1506,92,-1366,23,-901,28],[109,-1518,81,-1378,16,-917,15]],[[59,-1504,39,-1364,38,-905,-146],[47,-1489,27,-1349,44,-897,-154],[15,-1482,-6,-1342,19,-878,-112],[15,-1463,-13,-1323,7,-866,-122],[3,-1486,-22,-1346,-9,-872,-71],[27,-1470,17,-1330,9,-870,-110],[114,-1452,106,-1312,54,-854,-1],[237,-1441,224,-1301,140,-847,7],[278,-1443,271,-1303,186,-834,74,[[439,-1312,452,-1337,514,-1337,502,-1150,377,-1162]]],[279,-1432,264,-1292,186,-845,108,[[416,-1290,441,-1327,478,-1333,522,-1277,497,-1146,366,-1152]]],[199,-1445,186,-1305,132,-865,38,[[343,-1355,375,-1373,425,-1361,456,-1317,431,-1199,312,-1199]]],[185,-1456,156,-1316,119,-875,-103,[[404,-1315,416,-1340,448,-1328,454,-1202,367,-1202]]],[31,-1503,29,-1363,26,-897,-117],[36,-1503,26,-1363,31,-902,-133]],[[92,-1486,66,-1346,69,-891,73],[84,-1487,57,-1347,60,-886,84],[62,-1499,38,-1359,58,-887,57],[62,-1499,34,-1359,35,-886,103],[-19,-1474,-27,-1334,-42,-874,101],[80,-1472,59,-1332,36,-876,105],[110,-1447,94,-1307,57,-854,66],[174,-1433,157,-1293,74,-842,113],[198,-1408,184,-1268,73,-835,114],[208,-1408,187,-1268,95,-838,77],[161,-1435,141,-1295,81,-859,93],[120,-1461,99,-1321,65,-891,88],[99,-1460,77,-1320,64,-878,80],[67,-1486,48,-1346,48,-910,81]],[[4,-1499,3,-1359,9,-907,9],[-3,-1499,-1,-1359,-13,-891,42],[-7,-1498,-1,-1358,4,-881,-4],[19,-1498,21,-1358,20,-876,-6],[26,-1476,27,-1336,37,-865,13],[6,-1466,6,-1326,16,-862,-21],[-7,-1443,-9,-1303,2,-855,5],[-33,-1410,-34,-1270,-33,-835,8],[-46,-1377,-47,-1237,-52,-825,52],[-51,-1388,-49,-1248,-31,-826,-22],[-38,-1432,-36,-1292,-30,-844,24],[-42,-1454,-36,-1314,-45,-872,22],[-31,-1476,-25,-1336,-36,-878,5],[-16,-1476,-13,-1336,-10,-887,9]],[[-73,-1524,-51,-1384,-18,-914,-46],[-45,-1535,-27,-1395,0,-905,-42],[-51,-1524,-24,-1384,7,-896,-60],[-19,-1535,7,-1395,37,-888,4],[-10,-1512,15,-1372,32,-878,-59],[-58,-1502,-40,-1362,-17,-874,-24],[-123,-1469,-110,-1329,-63,-843,-80],[-230,-1424,-212,-1284,-147,-822,-92],[-280,-1413,-263,-1273,-181,-811,-109],[-262,-1414,-243,-1274,-166,-812,-54],[-186,-1436,-171,-1296,-128,-830,-49],[-145,-1458,-124,-1318,-90,-844,-42],[-125,-1491,-99,-1351,-55,-871,-29],[-106,-1502,-79,-1362,-70,-882,-32]],[[-84,-1552,-58,-1412,-46,-926,-26],[-65,-1541,-40,-1401,-13,-911,-69],[-55,-1519,-25,-1379,-10,-891,-40],[-39,-1508,-5,-1368,7,-881,-33],[-32,-1496,1,-1356,-1,-875,-67],[-95,-1498,-68,-1358,-52,-881,-30],[-183,-1486,-158,-1346,-95,-877,-85],[-285,-1486,-260,-1346,-138,-876,-138],[-330,-1474,-310,-1334,-150,-870,-66],[-306,-1497,-285,-1357,-133,-876,-117],[-241,-1508,-217,-1368,-110,-890,-56],[-177,-1519,-150,-1379,-95,-902,-117],[-137,-1530,-109,-1390,-65,-925,-59],[-117,-1552,-86,-1412,-54,-943,-66]],[[-96,-1547,-68,-1407,17,-930,-79],[-87,-1547,-60,-1407,9,-908,-88],[-79,-1525,-50,-1385,28,-898,-109],[-49,-1502,-24,-1362,45,-888,-73],[-68,-1480,-38,-1340,27,-874,-57],[-89,-1502,-65,-1362,11,-886,-88],[-135,-1513,-113,-1373,-10,-889,-77],[-215,-1514,-187,-1374,-108,-899,-47],[-234,-1524,-211,-1384,-111,-900,-47],[-225,-1524,-200,-1384,-105,-903,-68],[-185,-1547,-159,-1407,-80,-922,-58],[-143,-1547,-117,-1407,-37,-936,-88],[-121,-1548,-93,-1408,-14,-929,-72],[-123,-1570,-90,-1430,-15,-938,-114]]],"Plate72/w-cross":[[[25,-1483,18,-1353,6,-909,-10],[13,-1483,8,-1353,7,-919,18],[-2,-1482,-5,-1352,-17,-908,23],[-40,-1470,-36,-1340,-16,-899,-6],[-41,-1482,-37,-1352,-20,-899,-15],[-32,-1482,-26,-1352,-9,-909,-7],[-7,-1482,-2,-1352,2,-913,31],[52,-1457,47,-1327,32,-889,27],[51,-1456,50,-1326,36,-892,-6],[36,-1444,37,-1314,23,-887,-8],[25,-1444,26,-1314,5,-883,10],[21,-1445,20,-1315,17,-891,-8],[15,-1457,13,-1327,22,-887,-4],[6,-1445,5,-1315,1,-886,-19]],[[108,-1485,78,-1355,-4,-892,102],[93,-1461,63,-1331,-19,-874,54],[69,-1446,38,-1316,-38,-865,52],[60,-1434,25,-1304,-41,-856,46],[80,-1420,39,-1290,-32,-847,46],[119,-1445,86,-1315,5,-876,54],[147,-1472,126,-1342,36,-908,29],[197,-1421,184,-1291,102,-861,50],[221,-1421,215,-1291,102,-855,-4],[227,-1420,214,-1290,108,-859,6],[197,-1435,177,-1305,96,-872,43],[166,-1434,139,-1304,63,-881,85],[143,-1446,112,-1316,56,-894,149],[115,-1446,86,-1316,30,-887,75]],[[106,-1450,75,-1320,52,-868,10,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[95,-1456,63,-1326,49,-859,-9,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[80,-1426,44,-1296,46,-842,-1,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[70,-1438,30,-1308,33,-845,-48,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[91,-1373,45,-1243,47,-817,60,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[91,-1367,65,-1237,50,-824,-13,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[132,-1355,118,-1225,48,-824,-110,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[203,-1320,196,-1190,108,-805,47,[[269,-1191,322,-1197,334,-1233,387,-1256,469,-1256,422,-1038,222,-1079]],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[287,-1320,274,-1190,161,-803,-2,[[334,-1191,381,-1191,405,-1209,411,-1233,446,-1256,534,-1262,528,-1085,310,-1097]],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[232,-1320,226,-1190,124,-809,-26,[[287,-1191,328,-1197,352,-1215,357,-1250,464,-1268,493,-1085,245,-1085]],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[241,-1344,215,-1214,130,-807,14,[[325,-1197,355,-1233,378,-1256,467,-1262,502,-1109,290,-1103]],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[161,-1370,137,-1240,107,-823,-23,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[102,-1403,82,-1273,57,-852,-2,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]],[105,-1403,78,-1273,62,-851,48,[],[-354,-53,94,-88,201,53,147,177,24,183,-94,265,-147,383,-183,478,-348,501,-383,442]]],[[42,-1416,28,-1286,-7,-839,180],[61,-1382,41,-1252,33,-813,122],[18,-1404,5,-1274,-16,-822,135],[-9,-1403,-19,-1273,-28,-835,127],[25,-1392,7,-1262,-14,-819,120],[59,-1347,43,-1217,9,-804,116],[96,-1348,83,-1218,32,-806,100],[147,-1312,135,-1182,53,-771,167],[149,-1335,145,-1205,47,-805,172],[133,-1312,129,-1182,31,-774,171],[107,-1358,99,-1228,13,-799,182],[73,-1381,63,-1251,5,-823,116],[40,-1392,33,-1262,-9,-837,171],[2,-1392,0,-1262,-32,-846,123]],[[7,-1411,5,-1281,6,-848,10],[11,-1401,9,-1271,9,-834,56],[11,-1400,12,-1270,14,-833,50],[18,-1400,20,-1270,24,-829,43],[29,-1400,29,-1270,33,-828,48],[16,-1389,14,-1259,12,-826,66],[4,-1377,-1,-1247,1,-822,42],[-30,-1355,-31,-1225,-38,-796,83],[-50,-1300,-49,-1170,-50,-746,21],[-45,-1343,-44,-1213,-50,-781,50],[-26,-1378,-27,-1248,-31,-805,17],[-21,-1378,-19,-1248,-18,-804,-5],[1,-1389,-1,-1259,-11,-821,78],[-4,-1411,-4,-1281,-5,-832,56]],[[-62,-1443,-43,-1313,-18,-825,-77],[-50,-1443,-31,-1313,1,-832,-95],[-36,-1433,-13,-1303,7,-821,-74],[-20,-1434,5,-1304,16,-821,-52],[-19,-1411,7,-1281,18,-800,-73],[-45,-1410,-30,-1280,-7,-800,-35],[-96,-1399,-88,-1269,-37,-790,-55],[-224,-1354,-205,-1224,-130,-780,-159],[-239,-1333,-229,-1203,-128,-773,-108],[-245,-1332,-228,-1202,-138,-781,-148],[-198,-1376,-177,-1246,-125,-791,-119],[-124,-1399,-107,-1269,-76,-814,-109],[-103,-1400,-82,-1270,-38,-824,-130],[-69,-1434,-51,-1304,-16,-828,-87]],[[-86,-1460,-60,-1330,-7,-871,51],[-56,-1450,-34,-1320,6,-863,-1],[-58,-1439,-28,-1309,-3,-844,69],[-39,-1426,-7,-1296,-7,-829,-47],[-23,-1403,6,-1273,12,-811,-58],[-96,-1403,-69,-1273,-24,-821,-78],[-160,-1415,-139,-1285,-69,-833,-66],[-276,-1414,-251,-1284,-142,-846,-37],[-318,-1404,-297,-1274,-181,-841,57],[-310,-1403,-284,-1273,-169,-840,43],[-219,-1415,-198,-1285,-100,-853,18],[-147,-1427,-126,-1297,-66,-874,-25],[-105,-1439,-84,-1309,-43,-884,-75],[-88,-1437,-65,-1307,-8,-887,-61]],[[-81,-1473,-57,-1343,-20,-887,34],[-83,-1462,-57,-1332,-33,-873,18],[-72,-1451,-45,-1321,-1,-872,74],[-47,-1428,-24,-1298,12,-854,-10],[-52,-1428,-28,-1298,16,-848,32],[-77,-1427,-57,-1297,-4,-850,54],[-130,-1438,-109,-1308,-30,-853,37],[-189,-1438,-166,-1308,-87,-860,-22],[-247,-1427,-219,-1297,-122,-856,19],[-204,-1426,-182,-1296,-100,-858,-21],[-180,-1438,-154,-1308,-67,-866,41],[-137,-1439,-111,-1309,-49,-866,-15],[-104,-1439,-81,-1309,-37,-863,49],[-87,-1439,-64,-1309,-21,-871,34]]],"Plate72/m-fish":[[[5,-1572,4,-1432,10,-928,-32],[0,-1559,-1,-1419,-7,-927,-58],[-13,-1559,-11,-1419,-28,-919,-15],[-17,-1546,-16,-1406,-21,-918,-70],[-19,-1545,-21,-1405,-27,-905,-30],[-13,-1585,-16,-1445,-28,-891,-84],[-13,-1577,-13,-1437,-27,-890,-38],[13,-1567,12,-1427,17,-895,-58],[66,-1533,58,-1393,42,-903,-29],[39,-1533,42,-1393,43,-901,-63],[44,-1521,45,-1381,49,-908,-124],[30,-1522,33,-1382,35,-918,-123],[28,-1533,26,-1393,6,-914,-43],[4,-1535,4,-1395,3,-927,-85]],[[106,-1566,76,-1426,25,-951,-51],[101,-1554,71,-1414,27,-948,-88],[82,-1540,53,-1400,5,-924,3],[86,-1553,51,-1413,17,-931,17],[48,-1540,15,-1400,-14,-922,19],[26,-1527,0,-1387,-28,-915,-43],[89,-1527,55,-1387,-16,-909,89],[151,-1488,119,-1348,68,-887,35],[190,-1501,169,-1361,84,-885,-17],[237,-1501,217,-1361,107,-885,1],[248,-1501,224,-1361,109,-883,8],[216,-1514,194,-1374,99,-890,-2],[185,-1514,151,-1374,76,-906,-30],[144,-1540,108,-1400,60,-929,-54]],[[70,-1504,47,-1364,37,-900,-140],[77,-1493,51,-1353,46,-901,-151],[73,-1487,45,-1347,-2,-891,-122],[94,-1482,55,-1342,-7,-876,85],[21,-1463,-7,-1323,-1,-864,43,[[222,-1522,322,-1546,316,-1228,97,-1234,166,-1322,191,-1403]]],[34,-1490,3,-1350,0,-869,73,[[171,-1624,327,-1618,327,-1193,65,-1193,108,-1293,140,-1325,146,-1375,165,-1430]]],[11,-1468,-5,-1328,-23,-849,85,[[148,-1610,304,-1604,304,-1179,42,-1179,85,-1292,117,-1323,123,-1366,142,-1416]]],[103,-1432,84,-1292,28,-838,25,[[333,-1484,395,-1509,395,-1172,164,-1166,208,-1272,257,-1303,276,-1378]]],[177,-1460,161,-1320,53,-854,92,[[424,-1509,493,-1541,468,-1197,237,-1191,293,-1297,337,-1340,374,-1416]]],[218,-1466,206,-1326,65,-851,72],[214,-1466,202,-1326,51,-850,68],[251,-1473,223,-1333,88,-862,92],[174,-1517,143,-1377,50,-894,93],[99,-1506,73,-1366,21,-903,6]],[[33,-1485,21,-1345,-1,-894,131],[19,-1485,9,-1345,-4,-894,63],[65,-1485,43,-1345,45,-897,49],[39,-1484,21,-1344,22,-910,26],[-42,-1487,-44,-1347,-32,-895,74],[19,-1483,2,-1343,-2,-884,60],[65,-1486,42,-1346,31,-880,55],[112,-1448,87,-1308,25,-860,139],[128,-1423,110,-1283,76,-869,101],[155,-1421,138,-1281,95,-846,90],[153,-1421,135,-1281,87,-849,68],[147,-1434,127,-1294,83,-850,166],[92,-1460,75,-1320,59,-879,84],[21,-1459,14,-1319,-16,-861,124]],[[-19,-1497,-14,-1357,27,-884,-215],[-38,-1510,-28,-1370,-1,-901,-176],[-6,-1497,-3,-1357,12,-884,-30],[-12,-1510,-6,-1370,2,-920,1],[-8,-1509,0,-1369,8,-907,-33],[-45,-1509,-27,-1369,7,-908,-53],[-55,-1509,-38,-1369,-6,-899,-60],[-57,-1458,-45,-1318,-2,-884,-91],[-19,-1421,-23,-1281,-31,-849,-63],[-74,-1432,-68,-1292,-66,-847,42],[-53,-1421,-52,-1281,-59,-837,78],[-57,-1432,-53,-1292,-20,-841,-28],[-35,-1471,-31,-1331,-23,-857,19],[-15,-1497,-12,-1357,-7,-868,-114]],[[-51,-1515,-34,-1375,31,-902,-194],[-48,-1526,-31,-1386,41,-915,-269],[-45,-1516,-26,-1376,24,-910,-146],[-24,-1526,-5,-1386,3,-911,-64],[0,-1505,20,-1365,10,-898,-35],[14,-1505,31,-1365,36,-901,-36],[-10,-1493,4,-1353,11,-879,-39],[-88,-1450,-71,-1310,-39,-855,-3],[-127,-1437,-121,-1297,-67,-856,-55],[-170,-1426,-167,-1286,-72,-846,-96],[-172,-1416,-167,-1276,-88,-839,-80],[-161,-1438,-153,-1298,-71,-857,-108],[-104,-1483,-91,-1343,-18,-882,-135],[-68,-1494,-51,-1354,25,-889,-194]],[[-83,-1512,-57,-1372,-48,-914,-71],[-73,-1511,-48,-1371,-35,-905,-65],[-73,-1523,-45,-1383,-43,-907,-37],[-62,-1511,-31,-1371,-22,-891,-14],[-17,-1468,10,-1328,7,-886,38],[-30,-1550,0,-1410,29,-879,1],[-52,-1550,-26,-1410,14,-884,-20],[-130,-1499,-103,-1359,-65,-888,-36],[-207,-1499,-184,-1359,-106,-898,-82],[-262,-1490,-239,-1350,-157,-888,-96],[-263,-1500,-239,-1360,-154,-897,-58],[-241,-1489,-215,-1349,-131,-887,-86],[-141,-1512,-119,-1372,-82,-914,-73],[-99,-1522,-73,-1382,-45,-932,-91]],[[-81,-1535,-57,-1395,-10,-925,-32],[-80,-1545,-55,-1405,-6,-928,-99],[-81,-1524,-55,-1384,-9,-920,-143],[-77,-1523,-49,-1383,-1,-914,-94],[-100,-1547,-63,-1407,13,-904,-83],[-53,-1558,-29,-1418,9,-887,-113],[-49,-1558,-30,-1418,13,-881,-132],[-132,-1572,-102,-1432,-13,-860,-99],[-138,-1571,-118,-1431,-25,-898,-131],[-174,-1522,-152,-1382,-61,-907,-136],[-182,-1512,-157,-1372,-63,-905,-126],[-163,-1522,-139,-1382,-47,-898,-146],[-127,-1545,-101,-1405,-22,-936,-90],[-108,-1555,-79,-1415,-24,-943,-104]]],"Plate72/w-fish":[[[22,-1505,17,-1375,13,-914,-37],[16,-1493,11,-1363,7,-908,-49],[9,-1493,6,-1363,0,-902,26],[3,-1493,-1,-1363,-4,-901,-17],[-18,-1502,-19,-1372,-14,-891,6],[-18,-1525,-19,-1395,-4,-880,-13],[-5,-1525,-8,-1395,-7,-879,28],[81,-1502,62,-1372,26,-856,2],[96,-1488,80,-1358,35,-859,-13],[47,-1454,47,-1324,60,-869,-30],[38,-1441,40,-1311,46,-854,-16],[47,-1454,45,-1324,48,-870,1],[38,-1454,33,-1324,39,-883,-23],[16,-1466,13,-1336,28,-883,-48]],[[84,-1484,59,-1354,-1,-897,88],[64,-1471,43,-1341,-12,-890,25],[68,-1471,44,-1341,-2,-889,42],[53,-1471,28,-1341,-13,-887,15],[26,-1459,0,-1329,-29,-872,-41],[69,-1445,33,-1315,-31,-874,75],[22,-1479,5,-1349,-13,-864,-1],[113,-1433,90,-1303,26,-848,53],[167,-1445,150,-1315,67,-855,61],[201,-1432,188,-1302,79,-847,50],[206,-1434,190,-1304,84,-854,39],[197,-1434,178,-1304,69,-861,31],[146,-1445,121,-1315,32,-870,86],[130,-1445,98,-1315,35,-880,18]],[[64,-1421,43,-1291,40,-871,-160,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[62,-1421,40,-1291,26,-868,-138,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[63,-1424,38,-1294,34,-865,-164,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[89,-1413,52,-1283,26,-853,-51,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[68,-1402,30,-1272,32,-846,4,[[163,-1268,179,-1302,190,-1313,201,-1357,212,-1446,268,-1451,307,-1196,201,-1152,146,-1207]],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[24,-1434,-3,-1304,-11,-837,5,[[146,-1507,135,-1479,135,-1440,129,-1407,124,-1363,118,-1340,124,-1324,102,-1302,96,-1279,140,-1207,290,-1168,296,-1601,129,-1601]],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[74,-1423,43,-1293,25,-838,10,[[190,-1496,179,-1463,174,-1418,168,-1379,163,-1352,157,-1324,140,-1296,135,-1268,196,-1185,329,-1163,329,-1585,151,-1585]],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[121,-1382,96,-1252,35,-824,12,[[221,-1252,237,-1279,237,-1296,254,-1313,276,-1335,326,-1313,304,-1152,226,-1207]],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[151,-1357,140,-1227,53,-803,-36,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[194,-1363,186,-1233,71,-811,-55,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[214,-1366,199,-1236,104,-815,-101,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[230,-1368,205,-1238,130,-817,-29,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[119,-1413,102,-1283,62,-847,-58,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]],[110,-1418,81,-1288,56,-860,-90,[],[-333,-50,89,-83,189,50,139,166,22,172,-89,250,-139,361,-172,450,-327,472,-361,416]]],[[40,-1413,26,-1283,29,-839,119],[31,-1413,19,-1283,4,-826,72],[37,-1426,23,-1296,0,-850,107],[29,-1426,14,-1296,9,-852,81],[12,-1439,-3,-1309,-3,-857,134],[44,-1411,22,-1281,8,-854,119],[24,-1379,11,-1249,-11,-836,160],[55,-1352,44,-1222,29,-806,143],[94,-1350,84,-1220,25,-804,206],[99,-1351,94,-1221,25,-798,63],[96,-1350,92,-1220,23,-808,17],[92,-1375,85,-1245,36,-813,68],[55,-1388,46,-1258,-10,-836,281],[27,-1413,19,-1283,-33,-876,281]],[[4,-1427,3,-1297,5,-815,-123],[13,-1426,10,-1296,1,-821,-101],[-9,-1413,-5,-1283,-5,-810,-22],[13,-1426,13,-1296,5,-833,36],[5,-1414,10,-1284,27,-829,-23],[-57,-1424,-37,-1294,24,-815,-16],[13,-1423,13,-1293,10,-815,15],[-54,-1361,-42,-1231,-19,-789,62],[-45,-1361,-42,-1231,-43,-794,72],[-45,-1336,-46,-1206,-46,-771,-34],[-37,-1348,-39,-1218,-44,-769,38],[-45,-1374,-44,-1244,-66,-781,99],[-17,-1400,-18,-1270,-29,-811,16],[-13,-1426,-11,-1296,-22,-829,-3]],[[-22,-1442,-13,-1312,2,-828,-80],[-16,-1442,-7,-1312,12,-829,-108],[-11,-1443,0,-1313,7,-846,-52],[-7,-1442,7,-1312,21,-844,-9],[14,-1431,30,-1301,43,-856,-109],[3,-1421,21,-1291,35,-851,-75],[-3,-1420,9,-1290,31,-844,-78],[-75,-1398,-61,-1268,-20,-826,-65],[-140,-1366,-129,-1236,-70,-811,-73],[-177,-1366,-169,-1236,-87,-807,-39],[-173,-1366,-165,-1236,-90,-806,-7],[-158,-1366,-149,-1236,-82,-804,-47],[-108,-1377,-93,-1247,-47,-811,-131],[-68,-1409,-51,-1279,-16,-828,-130]],[[-92,-1456,-64,-1326,-24,-903,-117],[-87,-1446,-59,-1316,-30,-892,-77],[-84,-1446,-54,-1316,-20,-891,-42],[-65,-1446,-34,-1316,-3,-893,-115],[-46,-1474,-13,-1344,15,-881,-116],[-18,-1501,7,-1371,15,-887,-94],[-35,-1490,-14,-1360,20,-884,-104],[-187,-1422,-146,-1292,-51,-863,-149],[-195,-1433,-173,-1303,-68,-874,-166],[-238,-1433,-218,-1303,-104,-876,-89],[-249,-1433,-226,-1303,-111,-873,-129],[-213,-1433,-193,-1303,-85,-876,-90],[-172,-1444,-141,-1314,-83,-891,-9],[-112,-1467,-83,-1337,-27,-902,-52]],[[-95,-1469,-68,-1339,-60,-879,25],[-79,-1480,-55,-1350,-58,-894,38],[-83,-1469,-57,-1339,-34,-890,17],[-86,-1469,-56,-1339,-30,-888,-23],[-60,-1531,-33,-1401,-23,-883,-25],[-67,-1518,-40,-1388,-22,-875,-12],[-50,-1503,-31,-1373,-19,-876,-35],[-140,-1532,-108,-1402,-46,-873,-27],[-229,-1473,-185,-1343,-60,-875,-55],[-166,-1446,-145,-1316,-72,-882,5],[-160,-1446,-140,-1316,-69,-887,-77],[-166,-1446,-141,-1316,-66,-891,-79],[-134,-1435,-106,-1305,-64,-882,-9],[-111,-1457,-82,-1327,-37,-900,-29]]],"Plate72/m-hoe":[[[0,-1548,0,-1408,-29,-924,12],[-6,-1534,-4,-1394,-38,-906,36],[43,-1523,36,-1383,0,-898,49],[43,-1509,38,-1369,-3,-878,25],[36,-1498,35,-1358,-5,-870,47],[37,-1498,33,-1358,-5,-881,60],[25,-1509,20,-1369,-20,-879,50],[-2,-1509,-6,-1369,-25,-869,31],[-5,-1510,-13,-1370,-27,-868,22],[8,-1484,-6,-1344,-35,-851,-14],[-17,-1496,-25,-1356,-38,-857,-16],[-2,-1497,-12,-1357,-44,-876,29],[-5,-1509,-8,-1369,-46,-891,23],[8,-1522,5,-1382,-29,-895,6]],[[118,-1551,85,-1411,-1,-940,67],[89,-1551,61,-1411,-18,-931,-3],[100,-1525,66,-1385,-14,-917,33],[75,-1512,44,-1372,-33,-894,67],[67,-1487,36,-1347,-32,-892,-23],[92,-1500,61,-1360,-18,-896,39],[114,-1499,90,-1359,-11,-886,136],[210,-1500,179,-1360,54,-889,152],[236,-1499,213,-1359,73,-879,163],[256,-1499,236,-1359,93,-883,219],[262,-1501,240,-1361,92,-894,153],[245,-1499,220,-1359,83,-899,130],[176,-1512,146,-1372,39,-916,55],[112,-1539,84,-1399,8,-949,-49]],[[92,-1515,64,-1375,8,-898,135],[81,-1517,52,-1377,-3,-895,80],[33,-1515,8,-1375,-15,-884,78],[27,-1503,-4,-1363,-12,-877,94],[-3,-1492,-30,-1352,-45,-876,73],[29,-1492,5,-1352,-13,-878,56],[103,-1492,83,-1352,28,-874,111],[283,-1458,247,-1318,140,-846,128],[341,-1424,317,-1284,173,-816,206],[415,-1423,386,-1283,230,-824,79],[403,-1401,376,-1261,200,-811,123],[388,-1413,353,-1273,229,-824,188],[239,-1481,204,-1341,86,-866,199],[124,-1504,95,-1364,29,-892,162]],[[58,-1510,40,-1370,25,-889,-25],[43,-1511,25,-1371,-6,-873,-14],[32,-1499,9,-1359,-7,-864,19],[-13,-1498,-31,-1358,-42,-864,44],[-19,-1476,-39,-1336,-56,-850,79],[6,-1475,-11,-1335,-44,-850,45],[68,-1454,54,-1314,18,-829,40],[212,-1430,187,-1290,106,-824,72],[272,-1385,254,-1245,166,-795,5],[321,-1363,302,-1223,223,-783,-194],[328,-1363,306,-1223,184,-790,-7],[300,-1375,276,-1235,179,-813,-72],[174,-1453,152,-1313,100,-842,0],[84,-1488,65,-1348,26,-873,4]],[[7,-1511,5,-1371,-8,-913,140],[-5,-1511,-5,-1371,-19,-900,91],[-9,-1510,-11,-1370,-21,-905,101],[-15,-1497,-18,-1357,-4,-900,17],[-26,-1496,-27,-1356,-22,-897,22],[-21,-1484,-21,-1344,-11,-875,-17],[-8,-1459,-7,-1319,10,-869,-23],[19,-1445,19,-1305,-20,-860,179],[34,-1407,35,-1267,-8,-871,236],[39,-1419,42,-1279,5,-884,100],[35,-1406,38,-1266,0,-872,139],[30,-1407,33,-1267,-2,-868,146],[5,-1446,9,-1306,-34,-883,199],[-5,-1497,-3,-1357,-19,-901,263]],[[-37,-1516,-24,-1376,16,-912,-112],[-21,-1504,-10,-1364,13,-891,-101],[0,-1504,9,-1364,29,-891,-67],[-44,-1493,-20,-1353,-27,-887,-10],[-34,-1493,-11,-1353,-18,-882,-50],[-46,-1481,-26,-1341,-34,-875,-29],[-93,-1459,-74,-1319,-44,-866,-106],[-165,-1381,-146,-1241,-61,-814,-77],[-211,-1345,-194,-1205,-102,-782,-172],[-258,-1334,-238,-1194,-62,-792,-279],[-264,-1323,-241,-1183,-73,-787,-281],[-231,-1345,-210,-1205,-84,-783,-281],[-144,-1427,-122,-1287,-35,-844,-204],[-99,-1472,-74,-1332,-33,-882,-208]],[[-83,-1513,-57,-1373,7,-910,-117],[-73,-1502,-46,-1362,20,-899,-95],[-49,-1501,-20,-1361,40,-883,-169],[-15,-1500,13,-1360,68,-879,-133],[15,-1489,39,-1349,95,-869,-105],[-9,-1489,10,-1349,61,-875,-83],[-110,-1477,-88,-1337,5,-873,-163],[-249,-1455,-222,-1315,-76,-866,-138],[-348,-1421,-322,-1281,-128,-844,-184],[-388,-1410,-366,-1270,-155,-840,-93],[-388,-1421,-364,-1281,-147,-849,-164],[-348,-1421,-323,-1281,-115,-843,-127],[-221,-1456,-191,-1316,-45,-875,-138],[-107,-1502,-82,-1362,6,-910,-126]],[[-94,-1539,-67,-1399,-22,-925,-10],[-82,-1540,-54,-1400,-20,-923,-9],[-61,-1528,-31,-1388,-1,-904,-8],[-19,-1505,7,-1365,23,-884,2],[-19,-1505,11,-1365,23,-887,-13],[-34,-1494,-10,-1354,11,-885,-13],[-107,-1483,-84,-1343,-39,-877,-5],[-210,-1482,-186,-1342,-96,-869,-30],[-294,-1482,-270,-1342,-139,-868,-69],[-356,-1471,-329,-1331,-165,-863,-57],[-342,-1471,-317,-1331,-170,-855,-65],[-332,-1504,-300,-1364,-181,-885,-56],[-213,-1528,-181,-1388,-111,-913,-7],[-132,-1540,-101,-1400,-45,-919,-64]]],"Plate72/w-hoe":[[[13,-1485,9,-1355,-9,-910,34],[13,-1472,11,-1342,-15,-896,-10],[28,-1471,25,-1341,2,-885,11],[25,-1446,25,-1316,-9,-868,11],[34,-1445,33,-1315,-7,-857,40],[21,-1446,21,-1316,-7,-865,-67],[13,-1446,10,-1316,-15,-872,41],[-11,-1422,-13,-1292,-36,-850,39],[-43,-1420,-41,-1290,-61,-848,37],[-51,-1421,-50,-1291,-73,-849,60],[-45,-1420,-45,-1290,-60,-845,50],[-35,-1421,-36,-1291,-64,-853,55],[-25,-1434,-23,-1304,-46,-863,39],[-17,-1434,-14,-1304,-41,-874,13]],[[89,-1486,63,-1356,30,-930,-188],[85,-1472,58,-1342,13,-929,-250],[65,-1472,40,-1342,32,-911,-151],[58,-1446,32,-1316,32,-885,-92],[47,-1433,22,-1303,28,-876,-170],[76,-1420,49,-1290,30,-865,-207],[95,-1433,76,-1303,26,-873,-131],[158,-1421,139,-1291,42,-855,-53],[189,-1420,176,-1290,110,-852,-5],[228,-1420,213,-1290,128,-868,-52],[224,-1420,209,-1290,126,-859,-90],[204,-1421,187,-1291,132,-882,-93],[141,-1433,120,-1303,52,-871,-45],[124,-1433,93,-1303,83,-893,-198]],[[63,-1427,42,-1297,12,-831,-63,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[69,-1416,43,-1286,19,-823,-8,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[45,-1390,18,-1260,4,-804,73,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[49,-1373,14,-1243,12,-788,38,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[48,-1368,10,-1238,23,-789,-36,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[80,-1350,44,-1220,48,-770,17,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[135,-1339,107,-1209,73,-777,-14,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[205,-1314,187,-1184,55,-762,73,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[279,-1319,267,-1189,101,-754,140,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[357,-1305,338,-1175,186,-782,45,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[347,-1311,329,-1181,191,-782,57,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[341,-1316,314,-1186,165,-793,16,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[192,-1388,168,-1258,109,-815,3,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]],[146,-1396,111,-1266,96,-835,64,[],[-341,-51,91,-85,193,51,142,171,23,176,-91,256,-142,370,-176,461,-335,483,-370,426]]],[[51,-1399,35,-1269,11,-809,-10],[36,-1412,20,-1282,-22,-833,-4],[14,-1410,-4,-1280,-32,-826,14],[-16,-1398,-32,-1268,-57,-826,44],[-33,-1397,-48,-1267,-61,-814,31],[-16,-1398,-27,-1268,-66,-811,56],[49,-1398,40,-1268,-26,-813,62],[153,-1360,142,-1230,37,-773,23],[202,-1335,198,-1205,68,-753,41],[245,-1322,242,-1192,144,-767,-266],[262,-1310,253,-1180,116,-764,-41],[224,-1324,217,-1194,104,-771,-120],[128,-1361,116,-1231,61,-799,-83],[55,-1398,43,-1268,18,-831,-104]],[[-3,-1432,-2,-1302,-7,-875,37],[-6,-1432,-6,-1302,-12,-865,37],[-14,-1422,-14,-1292,-19,-855,39],[-14,-1422,-16,-1292,-12,-864,15],[-14,-1420,-18,-1290,-12,-852,-41],[-6,-1410,-10,-1280,-12,-847,-32],[-6,-1409,-5,-1279,-4,-849,-42],[24,-1319,23,-1189,24,-775,7],[31,-1273,33,-1143,-3,-748,31],[35,-1263,38,-1133,21,-738,169],[35,-1263,38,-1133,21,-750,11],[33,-1273,35,-1143,11,-750,175],[18,-1342,18,-1212,-2,-809,105],[9,-1409,7,-1279,7,-843,35]],[[-62,-1413,-43,-1283,-23,-860,-180],[-38,-1425,-24,-1295,12,-879,-139],[-17,-1413,-4,-1283,21,-859,-29],[-25,-1402,-7,-1272,8,-859,-29],[-10,-1401,6,-1271,24,-856,-4],[-35,-1390,-18,-1260,2,-851,-4],[-70,-1357,-57,-1227,-15,-822,-49],[-144,-1311,-128,-1181,-35,-787,-109],[-174,-1267,-164,-1137,-67,-759,-124],[-215,-1266,-203,-1136,-103,-753,-116],[-193,-1266,-185,-1136,-63,-740,-210],[-167,-1277,-159,-1147,-68,-753,-249],[-114,-1345,-99,-1215,-34,-815,-164],[-76,-1402,-57,-1272,-18,-852,-192]],[[-102,-1440,-72,-1310,-48,-876,147],[-99,-1429,-66,-1299,-21,-852,39],[-43,-1419,-16,-1289,-7,-844,56],[-36,-1395,-4,-1265,19,-820,61],[-25,-1407,7,-1277,9,-834,56],[-46,-1406,-18,-1276,5,-833,39],[-143,-1384,-113,-1254,-54,-819,68],[-251,-1372,-221,-1242,-111,-814,36],[-338,-1326,-311,-1196,-164,-794,-20],[-365,-1314,-344,-1184,-190,-787,134],[-390,-1326,-361,-1196,-243,-797,70],[-312,-1327,-292,-1197,-135,-809,101],[-208,-1395,-180,-1265,-91,-846,61],[-94,-1440,-72,-1310,-88,-919,197]],[[-85,-1481,-60,-1351,-10,-897,-3],[-75,-1458,-50,-1328,-12,-874,5],[-45,-1435,-20,-1305,11,-857,11],[-17,-1435,7,-1305,37,-848,14],[3,-1412,26,-1282,36,-836,0],[-29,-1412,-7,-1282,25,-839,-12],[-97,-1424,-76,-1294,-24,-850,-20],[-211,-1424,-185,-1294,-82,-844,-55],[-292,-1400,-266,-1270,-136,-836,-88],[-320,-1401,-298,-1271,-165,-843,-20],[-320,-1400,-297,-1270,-155,-839,-38],[-296,-1400,-270,-1270,-151,-842,-94],[-184,-1435,-158,-1305,-85,-874,-51],[-129,-1447,-99,-1317,-45,-890,-49]]],"Plate72/m-offer":[[[0,-1520,0,-1380,-10,-905,2],[-21,-1520,-15,-1380,-19,-906,-25],[-22,-1508,-16,-1368,-12,-905,-36],[-18,-1518,-12,-1378,-15,-902,-19],[-7,-1519,-5,-1379,-1,-912,-96],[-24,-1507,-19,-1367,-14,-892,-34],[-28,-1507,-23,-1367,-28,-891,-6],[-20,-1455,-19,-1315,-30,-848,-7],[-25,-1457,-23,-1317,-25,-852,-56],[-17,-1456,-18,-1316,-28,-851,-64],[-33,-1455,-30,-1315,-33,-837,-38],[-16,-1468,-16,-1328,-32,-852,-9],[-20,-1481,-17,-1341,-25,-871,-41],[10,-1483,7,-1343,-3,-878,-20]],[[74,-1551,52,-1411,-10,-942,180],[94,-1552,68,-1412,14,-958,59],[121,-1538,92,-1398,29,-936,91],[122,-1537,97,-1397,31,-938,116],[149,-1513,126,-1373,51,-914,56],[167,-1499,146,-1359,53,-900,112],[192,-1473,171,-1333,75,-876,81],[241,-1475,213,-1335,109,-875,95],[251,-1475,224,-1335,96,-880,114],[241,-1474,218,-1334,101,-874,150],[247,-1463,222,-1323,107,-871,94],[228,-1486,200,-1346,109,-881,157],[152,-1487,126,-1347,61,-890,140],[114,-1513,86,-1373,12,-933,208]],[[97,-1534,68,-1394,14,-890,73],[110,-1515,79,-1375,19,-878,117],[142,-1499,108,-1359,49,-868,48],[146,-1468,116,-1328,86,-858,-95],[177,-1463,152,-1323,47,-816,121],[222,-1409,197,-1269,70,-792,34],[254,-1379,231,-1239,115,-785,88],[304,-1356,277,-1216,138,-751,11],[314,-1353,290,-1213,115,-751,117],[353,-1337,323,-1197,143,-746,175],[344,-1316,315,-1176,144,-732,76],[373,-1322,324,-1182,190,-763,-64],[168,-1520,145,-1380,103,-873,80],[136,-1523,103,-1383,45,-887,136]],[[79,-1464,55,-1324,45,-859,-162],[89,-1476,64,-1336,37,-856,-135],[94,-1488,71,-1348,44,-867,-203],[112,-1450,88,-1310,84,-826,-172],[162,-1449,135,-1309,117,-828,-135],[191,-1426,165,-1286,134,-809,-107],[209,-1374,187,-1234,140,-786,-106],[218,-1386,201,-1246,148,-776,-107],[204,-1386,195,-1246,137,-777,-83],[206,-1386,199,-1246,150,-784,-133],[218,-1374,208,-1234,154,-763,-110],[195,-1399,181,-1259,129,-804,-159],[151,-1438,128,-1298,90,-846,-137],[94,-1489,71,-1349,48,-899,-105]],[[-26,-1470,-20,-1330,-53,-890,136],[-41,-1482,-31,-1342,-59,-899,115],[-50,-1471,-38,-1331,-59,-899,153],[-48,-1469,-37,-1329,-36,-886,103],[-38,-1432,-29,-1292,-48,-848,121],[-43,-1406,-31,-1266,-58,-822,122],[-39,-1406,-27,-1266,-52,-814,95],[-3,-1345,1,-1205,-20,-787,122],[-19,-1344,-10,-1204,-13,-788,114],[-24,-1358,-13,-1218,-26,-802,149],[-30,-1357,-17,-1217,-30,-809,85],[-26,-1394,-16,-1254,-33,-827,107],[-35,-1419,-25,-1279,-27,-847,61],[-26,-1446,-19,-1306,-30,-872,-18]],[[-118,-1498,-85,-1358,-82,-950,-281],[-109,-1498,-79,-1358,-89,-952,-281],[-134,-1487,-102,-1347,-99,-930,-169],[-131,-1476,-104,-1336,-85,-951,-198],[-143,-1421,-121,-1281,-106,-758,-111],[-100,-1388,-96,-1248,-12,-770,-193],[-166,-1344,-152,-1204,-58,-760,-183],[-174,-1344,-163,-1204,-92,-763,-91],[-197,-1344,-183,-1204,-120,-757,-88],[-174,-1332,-167,-1192,-79,-738,-101],[-178,-1343,-170,-1203,-80,-750,-144],[-169,-1343,-155,-1203,-83,-747,-151],[-135,-1399,-114,-1259,-117,-734,-167],[-92,-1432,-70,-1292,-67,-897,-281]],[[-92,-1527,-64,-1387,8,-909,-173],[-96,-1527,-68,-1387,9,-913,-234],[-136,-1526,-103,-1386,-21,-899,-198],[-146,-1503,-117,-1363,-40,-880,-131],[-174,-1459,-150,-1319,-43,-851,-63],[-236,-1425,-207,-1285,-81,-816,-107],[-271,-1415,-243,-1275,-97,-815,-168],[-310,-1414,-282,-1274,-141,-812,-38],[-328,-1403,-300,-1263,-137,-800,-152],[-335,-1402,-309,-1262,-137,-799,-97],[-311,-1392,-290,-1252,-132,-803,-101],[-279,-1403,-254,-1263,-110,-814,-26],[-167,-1470,-144,-1330,-66,-868,-114],[-118,-1515,-90,-1375,-9,-915,-137]],[[-102,-1544,-73,-1404,-33,-920,-17],[-92,-1544,-66,-1404,-32,-924,30],[-96,-1533,-72,-1393,-29,-913,16],[-109,-1532,-86,-1392,-42,-895,-18],[-151,-1521,-126,-1381,-73,-877,7],[-168,-1488,-148,-1348,-73,-852,-5],[-190,-1487,-173,-1347,-84,-849,-17],[-231,-1453,-210,-1313,-123,-824,-9],[-255,-1453,-233,-1313,-130,-822,-2],[-253,-1454,-234,-1314,-127,-818,-20],[-255,-1453,-235,-1313,-143,-821,1],[-239,-1475,-214,-1335,-121,-849,-11],[-160,-1498,-134,-1358,-64,-881,-29],[-118,-1544,-90,-1404,-48,-917,-19]]],"Plate72/w-offer":[[[3,-1457,2,-1327,-6,-903,2],[8,-1457,6,-1327,-10,-907,-23],[8,-1457,6,-1327,-6,-907,-25],[1,-1444,2,-1314,-3,-889,-9],[-9,-1457,-7,-1327,-16,-907,-2],[-13,-1431,-11,-1301,-22,-888,50],[16,-1444,10,-1314,-3,-884,19],[-10,-1406,-11,-1276,-32,-856,-3],[-2,-1406,-5,-1276,-37,-867,92],[3,-1406,-3,-1276,-5,-857,13],[-12,-1393,-14,-1263,-36,-852,-4],[-14,-1393,-14,-1263,-30,-843,40],[-1,-1419,-2,-1289,-13,-873,-12],[-9,-1419,-7,-1289,-9,-871,-5]],[[93,-1479,67,-1349,64,-915,110],[97,-1479,71,-1349,45,-905,160],[111,-1466,84,-1336,56,-900,266],[119,-1453,95,-1323,68,-880,141],[132,-1429,112,-1299,89,-863,161],[137,-1427,123,-1297,92,-842,162],[158,-1427,144,-1297,103,-849,147],[176,-1427,162,-1297,120,-836,108],[195,-1390,179,-1260,98,-821,191],[199,-1389,184,-1259,107,-823,100],[203,-1388,186,-1258,115,-812,135],[190,-1389,170,-1259,123,-815,91],[132,-1428,111,-1298,80,-874,194],[73,-1441,55,-1311,55,-903,101]],[[65,-1455,44,-1325,30,-872,-120,[],[-335,-50,89,-84,190,50,140,168,22,173,-89,252,-140,363,-173,453,-330,475,-363,419]],[81,-1452,57,-1322,37,-862,-63,[],[-335,-50,89,-84,190,50,140,168,22,173,-89,252,-140,363,-173,453,-330,475,-363,419]],[132,-1447,100,-1317,70,-852,-115,[],[-335,-50,89,-84,190,50,140,168,22,173,-89,252,-140,363,-173,453,-330,475,-363,419]],[138,-1421,110,-1291,49,-825,-112,[],[-335,-50,89,-84,190,50,140,168,22,173,-89,252,-140,363,-173,453,-330,475,-363,419]],[155,-1358,135,-1228,59,-814,-102,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[203,-1344,181,-1214,119,-775,-69,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[266,-1304,237,-1174,103,-751,41,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[299,-1292,271,-1162,150,-742,-46,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[284,-1298,264,-1168,131,-742,-78,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[341,-1306,310,-1176,164,-741,-51,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[327,-1301,298,-1171,148,-745,-17,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[310,-1318,274,-1188,145,-760,-72,[],[-346,-52,92,-86,196,52,144,173,23,179,-92,259,-144,374,-179,467,-340,490,-374,432]],[129,-1404,114,-1274,33,-825,-71,[],[-335,-50,89,-84,190,50,140,168,22,173,-89,252,-140,363,-173,453,-330,475,-363,419]],[123,-1413,93,-1283,55,-854,-60,[],[-335,-50,89,-84,190,50,140,168,22,173,-89,252,-140,363,-173,453,-330,475,-363,419]]],[[21,-1418,12,-1288,-10,-830,-161],[23,-1418,14,-1288,-11,-828,-155],[46,-1418,35,-1288,5,-819,-134],[59,-1392,48,-1262,9,-788,-113],[80,-1367,73,-1237,22,-764,-225],[122,-1342,112,-1212,48,-737,-185],[123,-1316,120,-1186,67,-740,-113],[173,-1316,165,-1186,99,-723,-114],[196,-1305,186,-1175,104,-721,-118],[213,-1316,202,-1186,131,-724,-125],[205,-1316,195,-1186,122,-721,-114],[177,-1317,165,-1187,98,-731,-86],[94,-1367,84,-1237,48,-789,-139],[63,-1405,48,-1275,19,-834,-83]],[[-15,-1391,-11,-1261,-21,-810,80],[-22,-1403,-17,-1273,-43,-817,95],[-11,-1390,-9,-1260,-23,-805,81],[-22,-1378,-17,-1248,-26,-790,92],[-28,-1339,-21,-1209,-42,-766,172],[-7,-1328,-4,-1198,-5,-745,106],[-20,-1315,-13,-1185,-25,-743,48],[-1,-1289,3,-1159,-12,-725,110],[-1,-1301,4,-1171,-24,-732,118],[8,-1288,11,-1158,-12,-729,176],[16,-1301,17,-1171,-8,-732,123],[6,-1301,8,-1171,-2,-736,99],[-1,-1353,1,-1223,8,-787,-31],[-13,-1415,-10,-1285,-19,-828,-2]],[[-68,-1411,-48,-1281,-25,-835,-66],[-63,-1412,-45,-1282,-17,-817,-104],[-79,-1411,-60,-1281,-30,-821,-73],[-87,-1390,-70,-1260,-23,-860,-92],[-98,-1336,-86,-1206,-52,-716,-63],[-145,-1314,-128,-1184,-83,-723,0],[-139,-1272,-130,-1142,-45,-735,-164],[-179,-1291,-164,-1161,-100,-723,-208],[-165,-1261,-157,-1131,-97,-727,-83],[-177,-1260,-168,-1130,-100,-710,-142],[-190,-1260,-177,-1130,-105,-690,-148],[-164,-1271,-151,-1141,-90,-706,-185],[-89,-1336,-78,-1206,-30,-735,16],[-62,-1379,-47,-1249,-20,-865,-223]],[[-100,-1452,-70,-1322,-78,-874,0],[-96,-1441,-68,-1311,-41,-863,-17],[-136,-1430,-103,-1300,-100,-863,0],[-145,-1408,-116,-1278,-107,-839,19],[-176,-1375,-150,-1245,-114,-808,115],[-221,-1332,-194,-1202,-99,-764,73],[-259,-1331,-232,-1201,-114,-766,32],[-287,-1321,-262,-1191,-145,-762,76],[-285,-1309,-265,-1179,-138,-749,91],[-303,-1298,-281,-1168,-142,-738,40],[-297,-1309,-276,-1179,-155,-761,27],[-264,-1310,-240,-1180,-119,-754,8],[-180,-1375,-153,-1245,-102,-815,16],[-96,-1408,-73,-1278,-75,-863,1]],[[-86,-1439,-61,-1309,-20,-851,-23],[-93,-1448,-67,-1318,-34,-860,-17],[-104,-1438,-78,-1308,-45,-851,-18],[-107,-1450,-84,-1320,-37,-849,-3],[-103,-1448,-90,-1318,-18,-838,-51],[-153,-1415,-135,-1285,-49,-822,-18],[-199,-1404,-177,-1274,-74,-806,-41],[-215,-1371,-196,-1241,-101,-765,-59],[-241,-1382,-220,-1252,-119,-773,-28],[-245,-1371,-225,-1241,-114,-763,-66],[-254,-1383,-231,-1253,-126,-774,-23],[-218,-1382,-196,-1252,-105,-778,-50],[-191,-1415,-157,-1285,-89,-826,-34],[-141,-1471,-107,-1341,-50,-872,-24]]],"High72/m-bow":[[[8,-1534,6,-1394,-22,-920,18],[14,-1535,11,-1395,-4,-921,-39],[5,-1535,5,-1395,-32,-916,27],[5,-1535,5,-1395,-21,-918,15],[-3,-1536,-2,-1396,-32,-914,93],[1,-1535,0,-1395,-42,-918,107],[1,-1549,-1,-1409,-40,-916,66],[46,-1570,31,-1430,-42,-900,99],[46,-1570,30,-1430,-31,-897,58],[46,-1571,29,-1431,-49,-894,67],[41,-1567,26,-1427,-42,-900,42],[42,-1562,28,-1422,-49,-901,99],[-5,-1522,-5,-1382,-29,-911,53],[14,-1522,10,-1382,6,-907,-5]],[[93,-1577,66,-1437,11,-969,114],[95,-1564,68,-1424,5,-961,122],[90,-1564,64,-1424,2,-950,120],[95,-1564,68,-1424,-7,-957,128],[82,-1564,58,-1424,5,-954,161],[76,-1576,53,-1436,2,-967,119],[73,-1576,50,-1436,-11,-967,133],[65,-1551,44,-1411,-21,-957,167],[67,-1551,45,-1411,-10,-959,121],[71,-1551,48,-1411,-14,-959,90],[76,-1551,51,-1411,-10,-957,87],[67,-1551,45,-1411,-7,-958,132],[91,-1551,64,-1411,1,-957,111],[87,-1551,61,-1411,19,-971,13]],[[110,-1537,77,-1397,32,-911,220],[97,-1536,67,-1396,30,-920,71],[101,-1525,70,-1385,27,-915,152],[94,-1525,65,-1385,32,-920,85],[82,-1537,56,-1397,39,-911,90],[73,-1536,50,-1396,22,-911,92],[90,-1536,63,-1396,21,-914,103],[93,-1537,66,-1397,31,-922,65],[97,-1537,70,-1397,40,-925,87],[93,-1525,67,-1385,43,-920,62],[78,-1536,56,-1396,37,-921,100],[97,-1525,69,-1385,31,-925,100],[88,-1537,62,-1397,27,-931,87],[92,-1525,64,-1385,35,-925,187]],[[51,-1528,34,-1388,7,-916,101],[59,-1540,40,-1400,24,-941,55],[38,-1515,24,-1375,0,-912,92],[49,-1515,32,-1375,-8,-919,120],[42,-1527,28,-1387,24,-929,30],[55,-1527,38,-1387,27,-926,44],[59,-1539,43,-1399,19,-925,68],[59,-1514,45,-1374,1,-905,68],[68,-1514,52,-1374,-8,-905,104],[46,-1502,37,-1362,-8,-906,61],[62,-1501,48,-1361,1,-901,85],[61,-1514,46,-1374,14,-920,90],[40,-1501,28,-1361,-1,-911,67],[53,-1514,36,-1374,31,-905,11]],[[-1,-1517,-1,-1377,8,-906,14],[-7,-1516,-6,-1376,-8,-906,31],[-15,-1516,-12,-1376,-20,-918,16],[-11,-1515,-9,-1375,-18,-912,-8],[-37,-1516,-28,-1376,-32,-919,-64],[-11,-1515,-8,-1375,-34,-912,-28],[-15,-1528,-10,-1388,-35,-929,-60],[3,-1515,6,-1375,-15,-912,-66],[-10,-1504,-3,-1364,-20,-910,-59],[-7,-1502,0,-1362,-15,-904,-9],[-3,-1515,3,-1375,-16,-916,-49],[-11,-1515,-5,-1375,-23,-914,-57],[-1,-1516,1,-1376,2,-921,-55],[-1,-1515,0,-1375,-18,-915,51]],[[-84,-1501,-59,-1361,-64,-884,96],[-88,-1501,-62,-1361,-78,-891,-103],[-63,-1501,-44,-1361,-47,-913,-165],[-77,-1514,-55,-1374,-54,-919,-91],[-92,-1501,-65,-1361,-70,-917,39],[-79,-1502,-55,-1362,-49,-918,-44],[-88,-1501,-61,-1361,-51,-918,-47],[-105,-1513,-74,-1373,-59,-930,-83],[-82,-1513,-56,-1373,-49,-931,-59],[-103,-1513,-72,-1373,-64,-926,-85],[-92,-1513,-64,-1373,-61,-931,-12],[-103,-1513,-72,-1373,-70,-930,-34],[-86,-1514,-60,-1374,-57,-928,-44],[-90,-1514,-64,-1374,-58,-937,-18]],[[-60,-1537,-40,-1397,4,-924,-10],[-64,-1526,-43,-1386,4,-919,-120],[-70,-1526,-47,-1386,6,-924,-136],[-62,-1525,-41,-1385,29,-921,-139],[-90,-1526,-62,-1386,11,-915,-129],[-77,-1525,-53,-1385,20,-910,-78],[-92,-1526,-65,-1386,-1,-908,-87],[-90,-1500,-64,-1360,8,-905,-66],[-96,-1500,-70,-1360,8,-905,-76],[-95,-1513,-69,-1373,2,-918,-81],[-99,-1498,-72,-1358,1,-903,-71],[-103,-1512,-74,-1372,4,-920,-96],[-92,-1513,-65,-1373,8,-928,-161],[-77,-1525,-53,-1385,12,-933,-77]],[[-112,-1569,-81,-1429,-48,-936,-13],[-100,-1556,-71,-1416,-36,-923,-8],[-108,-1557,-77,-1417,-35,-933,-22],[-95,-1556,-67,-1416,-30,-929,-12],[-104,-1544,-74,-1404,-42,-926,-29],[-109,-1544,-78,-1404,-46,-921,-40],[-106,-1543,-78,-1403,-30,-922,-59],[-115,-1530,-87,-1390,-55,-909,-25],[-120,-1530,-91,-1390,-57,-912,-39],[-126,-1530,-96,-1390,-64,-914,-29],[-122,-1530,-94,-1390,-69,-913,-16],[-118,-1530,-89,-1390,-57,-914,-32],[-106,-1530,-78,-1390,-31,-913,-21],[-111,-1530,-80,-1390,-37,-914,-26]]],"High72/w-bow":[[[-1,-1461,-1,-1331,-25,-896,33],[8,-1475,6,-1345,-21,-906,33],[-1,-1462,0,-1332,-3,-886,33],[-2,-1475,0,-1345,-18,-904,11],[29,-1462,22,-1332,7,-888,13],[16,-1462,11,-1332,-12,-888,14],[51,-1475,37,-1345,5,-887,61],[34,-1477,22,-1347,1,-869,24],[28,-1475,17,-1345,-11,-867,-20],[28,-1488,16,-1358,0,-881,3],[34,-1488,21,-1358,-3,-877,-52],[39,-1475,25,-1345,-11,-881,-12],[-9,-1450,-8,-1320,-23,-880,-21],[16,-1461,11,-1331,-7,-883,25]],[[91,-1492,65,-1362,50,-889,59],[82,-1478,58,-1348,14,-888,-11],[82,-1479,58,-1349,-6,-884,61],[82,-1467,58,-1337,9,-882,40],[69,-1467,48,-1337,4,-887,75],[58,-1479,40,-1349,0,-887,61],[52,-1466,35,-1336,2,-888,59],[89,-1479,62,-1349,29,-889,14],[71,-1478,49,-1348,26,-897,59],[69,-1466,47,-1336,13,-887,-14],[80,-1466,55,-1336,14,-887,47],[71,-1466,49,-1336,18,-886,50],[75,-1465,52,-1335,33,-891,63],[95,-1478,68,-1348,27,-888,-17]],[[64,-1459,43,-1329,35,-874,190],[80,-1459,55,-1329,21,-874,179],[72,-1459,49,-1329,24,-872,142],[76,-1459,51,-1329,22,-871,134],[63,-1459,42,-1329,16,-879,157],[78,-1459,54,-1329,24,-871,123],[95,-1447,67,-1317,36,-870,113],[87,-1459,62,-1329,31,-887,95],[76,-1459,54,-1329,9,-887,69],[75,-1446,54,-1316,11,-876,88],[73,-1459,53,-1329,21,-887,111],[93,-1459,67,-1329,20,-889,85],[91,-1459,64,-1329,31,-892,114],[91,-1459,64,-1329,43,-884,136]],[[32,-1433,21,-1303,-10,-849,173],[37,-1458,24,-1328,-5,-864,148],[50,-1445,33,-1315,-6,-852,113],[35,-1445,22,-1315,-5,-861,87],[50,-1445,34,-1315,0,-859,127],[45,-1421,31,-1291,-9,-846,124],[63,-1433,45,-1303,2,-858,156],[77,-1432,58,-1302,9,-854,112],[88,-1432,67,-1302,14,-858,127],[69,-1434,54,-1304,0,-854,146],[73,-1432,57,-1302,6,-846,123],[67,-1432,51,-1302,3,-848,102],[50,-1433,35,-1303,-14,-848,134],[43,-1445,30,-1315,6,-846,58]],[[-9,-1445,-7,-1315,-20,-874,-3],[-5,-1444,-4,-1314,-9,-880,-48],[-19,-1445,-15,-1315,-26,-869,9],[-24,-1432,-19,-1302,-22,-852,-28],[-18,-1444,-14,-1314,-18,-865,-62],[1,-1433,2,-1303,-14,-867,-31],[-7,-1444,-3,-1314,-14,-871,-47],[-3,-1407,1,-1277,-22,-847,-67],[-8,-1408,-1,-1278,-14,-846,-61],[3,-1408,7,-1278,-11,-846,-45],[5,-1408,9,-1278,2,-853,-78],[1,-1420,4,-1290,-10,-850,-85],[5,-1432,6,-1302,-3,-855,-25],[-3,-1432,-2,-1302,-29,-861,39]],[[-79,-1411,-56,-1281,-93,-938,-144],[-71,-1411,-50,-1281,-66,-818,48],[-2,-1398,2,-1268,29,-810,-123],[-60,-1411,-41,-1281,-23,-834,-169],[-61,-1411,-43,-1281,-20,-836,-37],[-51,-1410,-34,-1280,3,-834,-103],[-51,-1411,-34,-1281,-9,-829,-111],[-64,-1411,-43,-1281,-30,-838,-102],[-49,-1411,-32,-1281,-18,-836,-109],[-8,-1400,-1,-1270,17,-836,-99],[-51,-1411,-33,-1281,-12,-840,-86],[-17,-1411,-8,-1281,23,-834,-133],[-62,-1411,-43,-1281,-21,-844,-48],[-71,-1400,-50,-1270,-88,-833,-19]],[[-73,-1438,-50,-1308,-79,-874,67],[-73,-1436,-50,-1306,-86,-876,69],[-86,-1436,-59,-1306,-28,-861,-81],[-82,-1423,-56,-1293,-14,-861,-31],[-95,-1412,-66,-1282,-21,-854,4],[-88,-1412,-61,-1282,-25,-849,-59],[-78,-1398,-54,-1268,-18,-836,-30],[-101,-1412,-73,-1282,-33,-854,-32],[-116,-1410,-84,-1280,-54,-851,-62],[-116,-1424,-85,-1294,-31,-867,-77],[-112,-1411,-82,-1281,-33,-853,-95],[-120,-1412,-87,-1282,-53,-852,-56],[-114,-1423,-81,-1293,-47,-861,-72],[-75,-1425,-52,-1295,-78,-875,93]],[[-93,-1483,-66,-1353,-36,-892,45],[-75,-1483,-52,-1353,-17,-893,-50],[-97,-1470,-69,-1340,-21,-894,-69],[-84,-1470,-58,-1340,-16,-885,-52],[-86,-1457,-61,-1327,-15,-885,-73],[-94,-1457,-68,-1327,-23,-887,-13],[-94,-1457,-69,-1327,-25,-878,-47],[-112,-1431,-84,-1301,-47,-861,6],[-108,-1431,-82,-1301,-31,-863,10],[-121,-1431,-93,-1301,-47,-866,7],[-112,-1444,-86,-1314,-37,-871,3],[-106,-1431,-80,-1301,-45,-863,18],[-112,-1431,-82,-1301,-30,-868,-30],[-86,-1444,-62,-1314,-28,-874,-62]]],"High72/m-crossbow":[[[-5,-1540,-4,-1400,-33,-919,32],[-9,-1541,-6,-1401,-35,-918,28],[-9,-1541,-6,-1401,-26,-921,31],[-5,-1540,-3,-1400,-28,-919,21],[-13,-1540,-10,-1400,-33,-919,2],[-9,-1539,-7,-1399,-27,-920,-4],[-25,-1539,-20,-1399,-39,-919,7],[4,-1539,-1,-1399,-15,-909,-27],[-17,-1553,-17,-1413,-39,-912,6],[-27,-1528,-25,-1388,-46,-897,-8],[-34,-1541,-31,-1401,-55,-917,0],[-27,-1527,-24,-1387,-51,-903,14],[-18,-1539,-15,-1399,-34,-903,15],[-27,-1539,-21,-1399,-35,-907,26]],[[80,-1563,57,-1423,-13,-957,42],[84,-1563,60,-1423,2,-960,23],[87,-1563,62,-1423,-10,-958,47],[84,-1563,61,-1423,-4,-955,39],[98,-1563,73,-1423,-8,-951,169],[93,-1550,70,-1410,-12,-952,122],[133,-1550,101,-1410,23,-953,48],[120,-1536,91,-1396,25,-938,69],[116,-1536,88,-1396,1,-944,105],[129,-1536,99,-1396,0,-941,87],[120,-1536,92,-1396,26,-942,119],[140,-1537,106,-1397,34,-942,112],[102,-1536,75,-1396,4,-950,80],[102,-1536,73,-1396,4,-953,76]],[[91,-1533,63,-1393,31,-928,87],[97,-1520,68,-1380,35,-923,90],[95,-1519,67,-1379,25,-919,65],[99,-1520,71,-1380,36,-916,69],[110,-1519,81,-1379,33,-912,45],[112,-1519,86,-1379,48,-916,60],[117,-1507,91,-1367,46,-904,97],[133,-1520,105,-1380,76,-916,85],[128,-1508,103,-1368,73,-912,-5],[136,-1506,110,-1366,67,-912,10],[147,-1506,118,-1366,66,-910,25],[145,-1519,114,-1379,65,-922,57],[134,-1507,100,-1367,63,-913,88],[110,-1533,79,-1393,50,-930,72]],[[77,-1520,54,-1380,42,-926,26],[66,-1521,46,-1381,58,-918,40],[94,-1509,67,-1369,70,-919,13],[99,-1509,71,-1369,44,-923,44],[103,-1508,76,-1368,49,-920,33],[110,-1507,84,-1367,83,-918,51],[112,-1494,87,-1354,65,-917,65],[85,-1483,70,-1343,34,-900,62],[100,-1483,83,-1343,24,-896,72],[99,-1482,83,-1342,53,-901,71],[94,-1494,79,-1354,27,-898,90],[94,-1483,77,-1343,28,-905,94],[88,-1493,67,-1353,53,-900,77],[85,-1495,61,-1355,45,-906,21]],[[-15,-1506,-11,-1366,-8,-877,-55],[-17,-1518,-13,-1378,-12,-880,-31],[-9,-1494,-7,-1354,-12,-864,-1],[-23,-1494,-19,-1354,-17,-864,-21],[-13,-1494,-10,-1354,-15,-860,6],[-9,-1494,-6,-1354,-9,-860,-18],[-19,-1493,-12,-1353,-21,-862,-29],[-9,-1480,-3,-1340,-7,-852,-20],[-9,-1480,-2,-1340,-1,-864,-73],[0,-1480,5,-1340,-1,-864,-90],[-7,-1481,0,-1341,-9,-861,-28],[-11,-1481,-4,-1341,-13,-861,-24],[-23,-1482,-16,-1342,-22,-857,-25],[-23,-1482,-17,-1342,-28,-863,33]],[[-9,-1512,-3,-1372,17,-923,-122],[-30,-1511,-19,-1371,-1,-926,-127],[-35,-1511,-23,-1371,-9,-924,-23],[-28,-1486,-19,-1346,-8,-910,-75],[-31,-1486,-22,-1346,-14,-914,28],[-109,-1498,-82,-1358,-78,-926,-16],[-47,-1473,-36,-1333,-21,-902,22],[-35,-1472,-27,-1332,2,-903,-50],[-50,-1472,-39,-1332,-21,-901,-82],[-54,-1473,-42,-1333,-16,-911,-11],[-65,-1472,-50,-1332,-50,-909,26],[-66,-1473,-51,-1333,-42,-911,-52],[-64,-1473,-47,-1333,-23,-911,-50],[-49,-1486,-34,-1346,-3,-911,-155]],[[-82,-1506,-56,-1366,1,-914,-121],[-94,-1493,-66,-1353,-8,-893,-134],[-103,-1494,-73,-1354,-15,-906,-78],[-99,-1505,-71,-1365,-15,-905,-30],[-87,-1480,-64,-1340,-15,-888,-72],[-90,-1493,-69,-1353,-12,-904,-72],[-101,-1480,-79,-1340,-10,-883,-43],[-134,-1480,-106,-1340,-16,-876,-107],[-124,-1480,-100,-1340,-15,-881,-109],[-124,-1469,-101,-1329,-34,-873,-67],[-133,-1469,-107,-1329,-30,-874,-45],[-124,-1480,-98,-1340,-34,-880,-119],[-107,-1482,-80,-1342,-14,-888,-108],[-103,-1482,-73,-1342,-16,-885,-106]],[[-56,-1566,-39,-1426,-6,-930,-29],[-83,-1566,-59,-1426,-27,-933,-15],[-75,-1566,-53,-1426,-20,-932,-37],[-86,-1566,-61,-1426,-18,-925,-26],[-90,-1554,-66,-1414,-27,-927,-28],[-84,-1554,-64,-1414,-28,-921,-32],[-81,-1541,-65,-1401,-21,-913,-62],[-101,-1528,-82,-1388,-21,-905,-25],[-126,-1528,-102,-1388,-42,-900,-51],[-124,-1528,-102,-1388,-32,-896,-46],[-105,-1528,-88,-1388,-29,-893,-52],[-115,-1528,-93,-1388,-37,-897,-32],[-105,-1528,-79,-1388,-20,-899,9],[-100,-1528,-73,-1388,-33,-894,-66]]],"High72/w-crossbow":[[[15,-1462,11,-1332,1,-920,41],[21,-1475,16,-1345,7,-928,-9],[12,-1462,10,-1332,-3,-910,18],[17,-1475,13,-1345,11,-930,11],[17,-1475,13,-1345,-10,-914,18],[0,-1475,-1,-1345,-27,-931,15],[12,-1488,7,-1358,-6,-925,3],[11,-1463,5,-1333,-1,-918,28],[-9,-1462,-11,-1332,-20,-919,41],[11,-1462,3,-1332,-18,-917,25],[0,-1463,-5,-1333,-19,-919,14],[-1,-1462,-4,-1332,-18,-919,34],[13,-1463,8,-1333,-3,-920,1],[4,-1462,2,-1332,-3,-923,18]],[[79,-1497,56,-1367,61,-951,-78],[63,-1483,44,-1353,55,-944,-85],[85,-1497,61,-1367,78,-947,-98],[86,-1484,62,-1354,31,-930,-131],[86,-1484,64,-1354,30,-930,-107],[92,-1483,69,-1353,29,-925,-95],[89,-1482,68,-1352,20,-928,-52],[78,-1469,60,-1339,18,-896,52],[80,-1469,62,-1339,11,-898,102],[83,-1470,64,-1340,16,-897,80],[86,-1470,66,-1340,18,-897,97],[76,-1469,58,-1339,17,-900,121],[81,-1459,59,-1329,21,-906,-65],[77,-1484,55,-1354,24,-907,53]],[[104,-1484,73,-1354,39,-884,78],[108,-1458,76,-1328,37,-874,123],[108,-1459,77,-1329,25,-864,-47],[108,-1447,78,-1317,4,-867,-31],[93,-1459,68,-1329,26,-874,90],[108,-1445,82,-1315,39,-867,40],[113,-1445,88,-1315,32,-869,40],[117,-1458,93,-1328,48,-881,147],[119,-1447,96,-1317,41,-883,159],[129,-1447,104,-1317,55,-888,19],[134,-1447,107,-1317,63,-880,-23],[127,-1447,100,-1317,69,-885,60],[100,-1446,74,-1316,8,-877,-130],[108,-1446,77,-1316,32,-876,58]],[[5,-1408,0,-1278,-2,-828,43],[5,-1407,0,-1277,-15,-832,138],[15,-1406,8,-1276,2,-828,113],[9,-1405,4,-1275,-14,-828,126],[18,-1418,12,-1288,-24,-842,111],[26,-1406,21,-1276,-5,-821,87],[42,-1418,35,-1288,-1,-832,142],[39,-1418,36,-1288,10,-838,143],[61,-1419,53,-1289,7,-837,192],[68,-1418,59,-1288,35,-839,152],[74,-1420,64,-1290,22,-845,187],[61,-1418,52,-1288,14,-839,189],[55,-1418,42,-1288,3,-845,187],[46,-1419,32,-1289,-6,-840,201]],[[-11,-1438,-8,-1308,-16,-863,22],[-11,-1437,-9,-1307,-12,-857,5],[-40,-1437,-30,-1307,-18,-855,-3],[-38,-1425,-29,-1295,-15,-854,-8],[-40,-1425,-30,-1295,-15,-844,-47],[-36,-1425,-26,-1295,-24,-844,-34],[-22,-1424,-15,-1294,-17,-837,-2],[3,-1400,5,-1270,-6,-820,68],[-12,-1411,-5,-1281,2,-824,-11],[-21,-1411,-11,-1281,-6,-823,30],[-20,-1411,-10,-1281,-4,-823,-15],[-14,-1412,-7,-1282,-5,-823,12],[-30,-1412,-21,-1282,-10,-829,10],[-18,-1413,-13,-1283,-27,-838,77]],[[-81,-1425,-58,-1295,-62,-835,-209],[-77,-1412,-55,-1282,-51,-837,-117],[-99,-1413,-72,-1283,-71,-835,-124],[-96,-1425,-71,-1295,-49,-850,-19],[-77,-1386,-57,-1256,-28,-810,-90],[-83,-1400,-63,-1270,-40,-831,-49],[-86,-1412,-65,-1282,-57,-840,-23],[-57,-1348,-44,-1218,-14,-804,3],[-49,-1361,-38,-1231,-9,-811,-3],[-86,-1349,-66,-1219,-29,-797,-130],[-94,-1373,-72,-1243,-35,-827,-79],[-79,-1360,-60,-1230,-29,-815,-97],[-73,-1360,-53,-1230,-18,-813,-15],[-88,-1362,-63,-1232,-49,-817,-27]],[[-116,-1439,-82,-1309,-47,-861,50],[-109,-1415,-77,-1285,-49,-851,23],[-107,-1414,-76,-1284,-56,-851,30],[-116,-1427,-84,-1297,-41,-852,79],[-129,-1413,-96,-1283,-63,-848,-53],[-105,-1426,-80,-1296,-50,-849,20],[-125,-1426,-97,-1296,-62,-858,36],[-155,-1400,-121,-1270,-75,-829,114],[-133,-1387,-106,-1257,-70,-820,107],[-159,-1400,-127,-1270,-75,-836,18],[-128,-1400,-103,-1270,-44,-830,21],[-135,-1387,-106,-1257,-68,-830,-21],[-129,-1401,-96,-1271,-65,-834,69],[-112,-1388,-80,-1258,-42,-827,43]],[[-89,-1465,-64,-1335,-34,-878,-30],[-87,-1451,-62,-1321,-37,-869,-35],[-91,-1451,-65,-1321,-44,-874,-35],[-89,-1463,-64,-1333,-36,-881,-47],[-109,-1452,-81,-1322,-44,-874,-16],[-113,-1450,-86,-1320,-55,-874,-74],[-135,-1437,-105,-1307,-62,-855,-60],[-148,-1425,-117,-1295,-54,-858,-75],[-164,-1438,-131,-1308,-61,-861,-56],[-140,-1437,-113,-1307,-48,-865,-95],[-131,-1450,-107,-1320,-58,-873,-54],[-126,-1451,-101,-1321,-54,-878,-67],[-122,-1451,-92,-1321,-53,-878,-52],[-103,-1451,-75,-1321,-73,-873,-41]]],"Low72/m-bow":[[[-6,-1554,-5,-1414,-21,-922,0],[-2,-1554,-1,-1414,-19,-922,-10],[2,-1556,2,-1416,-6,-933,1],[-9,-1543,-6,-1403,-27,-919,28],[2,-1555,2,-1415,-25,-930,57],[-22,-1541,-17,-1401,-40,-918,43],[-11,-1554,-10,-1414,-35,-934,58],[-18,-1528,-17,-1388,-44,-907,68],[-22,-1528,-21,-1388,-33,-903,52],[-24,-1528,-23,-1388,-49,-904,72],[-31,-1528,-29,-1388,-45,-907,17],[-26,-1528,-24,-1388,-48,-901,63],[-11,-1528,-10,-1388,-1,-908,2],[-15,-1528,-12,-1388,-7,-913,-24]],[[88,-1553,62,-1413,-3,-954,82],[77,-1554,54,-1414,-2,-951,76],[86,-1554,61,-1414,-3,-948,44],[90,-1554,64,-1414,-21,-951,172],[84,-1554,59,-1414,4,-946,89],[66,-1553,45,-1413,-14,-948,91],[66,-1554,45,-1414,-20,-942,111],[60,-1554,40,-1414,-2,-947,90],[64,-1554,43,-1414,-11,-941,105],[58,-1554,38,-1414,-19,-951,78],[73,-1553,49,-1413,-8,-948,113],[75,-1542,51,-1402,-8,-949,104],[90,-1541,63,-1401,1,-945,159],[69,-1554,48,-1414,-6,-954,63]],[[81,-1542,55,-1402,18,-937,119],[89,-1542,61,-1402,20,-935,150],[93,-1531,64,-1391,21,-933,148],[87,-1531,59,-1391,28,-934,74],[81,-1518,55,-1378,24,-919,104],[68,-1518,46,-1378,24,-914,108],[76,-1530,53,-1390,18,-928,107],[98,-1529,70,-1389,25,-928,89],[90,-1530,65,-1390,33,-929,80],[96,-1518,69,-1378,23,-928,94],[83,-1518,60,-1378,36,-927,112],[92,-1529,66,-1389,18,-930,105],[93,-1529,66,-1389,35,-931,99],[95,-1531,67,-1391,24,-940,163]],[[50,-1502,34,-1362,-4,-921,134],[39,-1504,25,-1364,-1,-924,105],[52,-1502,34,-1362,12,-923,63],[54,-1502,36,-1362,2,-927,112],[60,-1502,41,-1362,9,-920,75],[58,-1502,40,-1362,12,-915,70],[46,-1515,33,-1375,-3,-929,64],[65,-1515,49,-1375,0,-918,53],[58,-1528,45,-1388,7,-928,62],[80,-1515,62,-1375,12,-918,57],[67,-1516,52,-1376,6,-933,56],[56,-1528,43,-1388,-1,-929,84],[53,-1528,38,-1388,2,-932,73],[41,-1528,28,-1388,19,-930,-73]],[[-11,-1518,-8,-1378,-28,-911,67],[-27,-1531,-21,-1391,-42,-922,93],[-15,-1531,-12,-1391,-28,-931,164],[-15,-1530,-12,-1390,-18,-933,51],[-1,-1519,-1,-1379,-25,-927,102],[0,-1532,1,-1392,-33,-940,18],[3,-1518,4,-1378,-37,-922,57],[6,-1507,8,-1367,-25,-907,33],[4,-1518,8,-1378,-27,-920,64],[16,-1519,17,-1379,-8,-917,-23],[9,-1519,12,-1379,-21,-917,46],[7,-1518,9,-1378,-24,-915,45],[7,-1518,7,-1378,-19,-919,90],[-15,-1519,-11,-1379,-26,-915,127]],[[-35,-1501,-23,-1361,-11,-866,-171],[-92,-1502,-66,-1362,-30,-898,-259],[-41,-1501,-27,-1361,-7,-910,-201],[-20,-1501,-11,-1361,10,-906,-113],[-43,-1501,-29,-1361,-2,-904,-145],[-20,-1501,-11,-1361,15,-907,-54],[-13,-1500,-6,-1360,21,-905,-77],[-35,-1501,-21,-1361,9,-922,-66],[-69,-1501,-46,-1361,-14,-927,-54],[-51,-1501,-33,-1361,0,-928,-17],[-26,-1501,-14,-1361,28,-927,-58],[-39,-1501,-24,-1361,18,-923,-77],[-33,-1501,-20,-1361,22,-922,-93],[-101,-1502,-72,-1362,-30,-929,-172]],[[-95,-1524,-66,-1384,-23,-908,-46],[-95,-1523,-66,-1383,-16,-912,-50],[-63,-1523,-42,-1383,19,-908,-112],[-80,-1512,-54,-1372,0,-901,-131],[-95,-1512,-65,-1372,-13,-900,-116],[-101,-1512,-71,-1372,-33,-898,-86],[-95,-1512,-67,-1372,-3,-899,-112],[-133,-1512,-96,-1372,-27,-894,-121],[-116,-1510,-84,-1370,-18,-902,-144],[-120,-1511,-88,-1371,-26,-902,-75],[-122,-1510,-89,-1370,-22,-899,-95],[-126,-1500,-92,-1360,-4,-895,-143],[-107,-1512,-76,-1372,-5,-915,-186],[-118,-1511,-83,-1371,-41,-923,-55]],[[-88,-1535,-62,-1395,-39,-910,-17],[-88,-1548,-62,-1408,-35,-926,-46],[-90,-1548,-63,-1408,-27,-919,-46],[-98,-1548,-69,-1408,-30,-913,-38],[-100,-1546,-71,-1406,-39,-918,-39],[-85,-1535,-61,-1395,-24,-908,-21],[-105,-1547,-77,-1407,-37,-929,-46],[-122,-1547,-92,-1407,-56,-920,2],[-129,-1547,-98,-1407,-73,-919,-14],[-122,-1547,-94,-1407,-71,-917,-15],[-125,-1547,-96,-1407,-84,-918,7],[-125,-1547,-94,-1407,-55,-920,-30],[-120,-1573,-88,-1433,-61,-936,-19],[-105,-1559,-76,-1419,-61,-935,6]]],"Low72/w-bow":[[[7,-1472,5,-1342,-9,-919,27],[0,-1472,0,-1342,-26,-915,47],[2,-1471,2,-1341,-27,-916,42],[-4,-1471,-2,-1341,-6,-914,20],[-4,-1471,-3,-1341,6,-910,-17],[-13,-1471,-11,-1341,12,-909,-38],[-9,-1471,-8,-1341,-4,-906,46],[-4,-1444,-7,-1314,5,-889,-5],[-4,-1445,-7,-1315,-9,-887,24],[-6,-1444,-9,-1314,-9,-890,22],[-18,-1445,-18,-1315,-8,-882,31],[-9,-1445,-10,-1315,1,-883,1],[-13,-1444,-11,-1314,-7,-881,21],[7,-1445,5,-1315,-19,-881,14]],[[81,-1498,57,-1368,30,-926,32],[63,-1499,44,-1369,54,-922,59],[72,-1499,51,-1369,12,-917,23],[80,-1499,57,-1369,9,-912,59],[65,-1499,45,-1369,16,-920,32],[78,-1487,55,-1357,11,-913,77],[83,-1486,58,-1356,-7,-911,25],[85,-1459,59,-1329,11,-899,56],[80,-1459,55,-1329,-2,-900,107],[65,-1461,44,-1331,-15,-899,120],[79,-1459,54,-1329,-12,-894,71],[78,-1459,54,-1329,-8,-895,124],[76,-1459,53,-1329,12,-900,111],[58,-1459,40,-1329,22,-899,14]],[[85,-1461,59,-1331,39,-892,96],[87,-1461,60,-1331,21,-892,123],[89,-1461,61,-1331,32,-893,117],[85,-1461,58,-1331,16,-893,55],[87,-1461,60,-1331,6,-888,119],[89,-1460,62,-1330,16,-887,100],[71,-1447,49,-1317,11,-884,91],[74,-1447,52,-1317,19,-885,92],[76,-1447,54,-1317,4,-882,54],[67,-1435,48,-1305,7,-882,65],[62,-1447,45,-1317,16,-882,72],[69,-1461,49,-1331,10,-897,111],[86,-1461,61,-1331,22,-900,127],[71,-1461,49,-1331,20,-895,171]],[[18,-1432,10,-1302,-3,-856,74],[21,-1432,12,-1302,-10,-859,101],[19,-1432,10,-1302,-6,-856,82],[26,-1432,15,-1302,-10,-853,80],[20,-1434,11,-1304,-1,-866,67],[26,-1419,17,-1289,-3,-848,59],[26,-1432,18,-1302,0,-855,31],[59,-1445,45,-1315,21,-862,89],[63,-1434,49,-1304,21,-860,78],[59,-1433,46,-1303,16,-858,93],[46,-1432,37,-1302,4,-861,98],[48,-1432,36,-1302,2,-858,120],[26,-1433,18,-1303,-8,-862,97],[37,-1433,25,-1303,-6,-860,110]],[[-14,-1410,-10,-1280,-16,-844,22],[-1,-1422,-1,-1292,3,-859,-22],[-1,-1411,-1,-1281,11,-864,-97],[-4,-1422,-4,-1292,-5,-845,-102],[-22,-1411,-17,-1281,-19,-845,20],[-3,-1422,-1,-1292,-3,-840,-46],[-12,-1422,-7,-1292,-6,-864,43],[9,-1436,11,-1306,17,-882,0],[1,-1435,5,-1305,11,-879,-5],[7,-1435,10,-1305,14,-885,-9],[5,-1435,9,-1305,22,-883,28],[-10,-1436,-4,-1306,-14,-863,78],[-3,-1436,-1,-1306,-4,-870,3],[-9,-1436,-7,-1306,-24,-865,123]],[[-76,-1434,-54,-1304,-47,-862,0],[-59,-1434,-41,-1304,-41,-900,-102],[-58,-1434,-40,-1304,-15,-862,3],[-94,-1434,-68,-1304,-63,-879,-111],[-53,-1422,-36,-1292,-19,-884,-80],[-52,-1434,-36,-1304,-6,-883,-55],[-75,-1422,-52,-1292,-39,-876,-104],[-19,-1408,-10,-1278,-2,-866,-32],[-38,-1409,-24,-1279,-21,-874,-50],[-42,-1408,-27,-1278,-13,-873,0],[-42,-1408,-27,-1278,-5,-872,-93],[-53,-1396,-35,-1266,-15,-860,-61],[-36,-1409,-23,-1279,6,-878,-131],[-60,-1408,-41,-1278,-36,-855,27]],[[-109,-1422,-77,-1292,-89,-866,92],[-86,-1434,-60,-1304,-82,-883,136],[-95,-1434,-66,-1304,-37,-862,-63],[-125,-1434,-88,-1304,-43,-857,-79],[-117,-1434,-83,-1304,-29,-859,-99],[-128,-1421,-91,-1291,-38,-846,-103],[-104,-1434,-74,-1304,-31,-858,-100],[-115,-1410,-83,-1280,-39,-850,-110],[-115,-1410,-83,-1280,-37,-846,-26],[-128,-1398,-93,-1268,-40,-840,-47],[-123,-1410,-90,-1280,-28,-846,-25],[-116,-1410,-84,-1280,-27,-849,-52],[-128,-1397,-92,-1267,-56,-833,-91],[-115,-1410,-81,-1280,-109,-867,83]],[[-110,-1470,-79,-1340,-35,-872,-56],[-88,-1470,-62,-1340,-26,-879,-41],[-99,-1470,-70,-1340,-25,-891,-26],[-112,-1457,-80,-1327,-42,-872,-31],[-119,-1457,-85,-1327,-31,-872,-45],[-108,-1470,-78,-1340,-41,-878,-45],[-114,-1470,-84,-1340,-37,-883,-41],[-110,-1457,-83,-1327,-34,-869,-38],[-117,-1457,-89,-1327,-26,-865,-12],[-113,-1457,-86,-1327,-28,-865,-32],[-119,-1457,-91,-1327,-40,-868,-30],[-123,-1457,-93,-1327,-44,-866,-22],[-119,-1458,-88,-1328,-46,-869,-16],[-95,-1471,-68,-1341,-35,-885,-1]]],"Low72/m-crossbow":[[[-13,-1560,-9,-1420,-18,-941,6],[-13,-1572,-9,-1432,-26,-951,19],[14,-1560,11,-1420,-4,-951,12],[-6,-1559,-4,-1419,-23,-935,36],[-8,-1560,-6,-1420,-7,-943,18],[-4,-1547,-3,-1407,-10,-934,-1],[-6,-1545,-7,-1405,-7,-930,15],[-8,-1507,-10,-1367,-14,-886,-1],[-26,-1507,-24,-1367,-25,-894,-18],[-26,-1507,-24,-1367,-34,-897,-9],[-23,-1507,-23,-1367,-24,-895,-7],[-23,-1507,-21,-1367,-20,-902,-4],[-28,-1519,-22,-1379,-8,-903,-19],[-17,-1509,-13,-1369,-9,-908,8]],[[102,-1566,73,-1426,14,-960,136],[78,-1566,55,-1426,-28,-965,24],[83,-1553,59,-1413,-29,-954,95],[89,-1553,65,-1413,-31,-956,79],[78,-1553,58,-1413,-20,-952,43],[74,-1553,56,-1413,-28,-949,121],[78,-1527,60,-1387,-19,-933,90],[100,-1553,76,-1413,-12,-964,19],[96,-1553,73,-1413,-12,-949,84],[92,-1553,70,-1413,-27,-954,104],[101,-1541,77,-1401,-19,-954,63],[87,-1553,66,-1413,-13,-949,88],[89,-1553,66,-1413,-13,-944,121],[91,-1541,65,-1401,-8,-950,36]],[[111,-1526,78,-1386,21,-907,89],[96,-1513,67,-1373,5,-915,38],[98,-1513,69,-1373,19,-912,75],[107,-1502,77,-1362,6,-913,55],[124,-1502,92,-1362,29,-918,64],[107,-1513,82,-1373,19,-907,87],[120,-1500,94,-1360,20,-905,94],[149,-1526,117,-1386,48,-903,132],[151,-1514,120,-1374,47,-902,97],[155,-1514,124,-1374,41,-908,114],[130,-1527,105,-1387,23,-907,102],[142,-1526,111,-1386,43,-912,70],[116,-1526,86,-1386,37,-904,103],[114,-1515,82,-1375,43,-906,51]],[[66,-1533,46,-1393,22,-916,46],[66,-1520,45,-1380,20,-916,87],[68,-1520,48,-1380,31,-918,67],[62,-1494,43,-1354,7,-907,62],[73,-1508,54,-1368,2,-920,77],[71,-1507,54,-1367,23,-919,69],[79,-1494,63,-1354,15,-912,113],[98,-1494,80,-1354,32,-914,99],[107,-1494,88,-1354,18,-921,121],[117,-1508,96,-1368,46,-929,74],[101,-1494,84,-1354,25,-921,88],[116,-1495,93,-1355,38,-927,72],[103,-1494,78,-1354,29,-923,77],[90,-1509,65,-1369,45,-925,6]],[[-4,-1493,-3,-1353,-8,-845,13],[-4,-1505,-3,-1365,-2,-852,12],[-12,-1494,-10,-1354,-8,-843,22],[-8,-1493,-7,-1353,4,-841,12],[-21,-1481,-16,-1341,-12,-828,13],[-8,-1468,-5,-1328,-1,-814,3],[-6,-1480,-2,-1340,6,-838,50],[-12,-1481,-5,-1341,5,-832,2],[-16,-1480,-8,-1340,-5,-825,-17],[-19,-1480,-9,-1340,14,-824,-46],[-25,-1481,-13,-1341,-3,-831,10],[-16,-1482,-8,-1342,-5,-842,36],[-28,-1493,-20,-1353,-28,-848,96],[-29,-1481,-21,-1341,-23,-836,89]],[[-113,-1494,-81,-1354,-63,-900,-234],[-109,-1470,-79,-1330,-67,-876,-274],[-101,-1482,-73,-1342,-41,-902,-281],[-105,-1481,-77,-1341,-52,-900,-261],[-119,-1470,-89,-1330,-73,-885,-264],[-47,-1481,-36,-1341,12,-883,-281],[-35,-1481,-27,-1341,28,-897,-281],[-58,-1481,-45,-1341,6,-907,-235],[-60,-1481,-46,-1341,20,-903,-281],[-64,-1480,-50,-1340,8,-914,-256],[-123,-1468,-94,-1328,-41,-890,-281],[-119,-1468,-90,-1328,-50,-892,-265],[-117,-1469,-87,-1329,-59,-901,-185],[-117,-1469,-85,-1329,-41,-892,-281]],[[-78,-1501,-54,-1361,8,-911,-59],[-103,-1501,-72,-1361,-15,-903,-33],[-109,-1501,-77,-1361,-8,-905,-37],[-107,-1501,-77,-1361,-10,-902,-38],[-109,-1513,-80,-1373,-10,-911,-93],[-107,-1513,-81,-1373,-13,-912,-34],[-109,-1513,-85,-1373,-14,-909,-47],[-146,-1489,-115,-1349,-29,-885,-92],[-152,-1488,-121,-1348,-43,-886,-56],[-154,-1488,-123,-1348,-48,-887,-75],[-140,-1488,-112,-1348,-31,-882,-90],[-156,-1477,-122,-1337,-44,-888,-77],[-147,-1488,-110,-1348,-32,-885,-88],[-121,-1478,-87,-1338,-15,-884,-83]],[[-89,-1538,-63,-1398,-19,-915,-21],[-82,-1551,-58,-1411,-16,-922,3],[-90,-1550,-64,-1410,-16,-919,-42],[-101,-1539,-73,-1399,-24,-914,-35],[-101,-1538,-75,-1398,-23,-912,-33],[-101,-1514,-77,-1374,-24,-895,-44],[-93,-1526,-74,-1386,-21,-901,-22],[-124,-1488,-100,-1348,-47,-870,-36],[-124,-1514,-101,-1374,-51,-884,-29],[-135,-1501,-110,-1361,-49,-878,-72],[-131,-1501,-107,-1361,-37,-879,-45],[-135,-1501,-107,-1361,-33,-881,-49],[-124,-1513,-94,-1373,-37,-882,-45],[-109,-1500,-80,-1360,-50,-877,-45]]],"Low72/w-crossbow":[[[4,-1482,3,-1352,-5,-913,31],[-5,-1471,-3,-1341,-40,-917,10],[0,-1471,0,-1341,-30,-924,-8],[-9,-1470,-6,-1340,-34,-913,-3],[-1,-1470,0,-1340,-28,-911,1],[6,-1470,3,-1340,-27,-914,5],[6,-1470,2,-1340,-26,-909,8],[-25,-1444,-22,-1314,-39,-887,-7],[-21,-1445,-20,-1315,-38,-893,-32],[-15,-1445,-16,-1315,-36,-898,-27],[-7,-1444,-10,-1314,-32,-890,-45],[-9,-1445,-10,-1315,-25,-892,-9],[-7,-1445,-6,-1315,-21,-895,-39],[2,-1444,1,-1314,-20,-896,11]],[[97,-1501,70,-1371,91,-910,-79],[82,-1489,59,-1359,83,-912,-70],[87,-1489,63,-1359,90,-907,-66],[74,-1490,54,-1360,84,-909,-45],[91,-1488,68,-1358,94,-901,-72],[82,-1488,62,-1358,64,-906,-90],[95,-1488,72,-1358,80,-896,-73],[104,-1462,79,-1332,32,-885,102],[83,-1475,63,-1345,37,-894,-2],[91,-1449,70,-1319,42,-888,-104],[95,-1462,73,-1332,41,-898,-85],[95,-1462,72,-1332,39,-895,-5],[95,-1462,70,-1332,43,-904,-69],[97,-1462,70,-1332,51,-895,-56]],[[84,-1460,58,-1330,38,-900,13],[99,-1449,69,-1319,54,-903,-89],[101,-1461,72,-1331,31,-915,-60],[111,-1447,80,-1317,38,-897,-7],[124,-1460,92,-1330,33,-899,146],[116,-1460,88,-1330,36,-900,55],[124,-1447,96,-1317,37,-895,37],[124,-1447,98,-1317,57,-887,-14],[143,-1435,114,-1305,51,-882,-26],[138,-1435,110,-1305,42,-882,-15],[141,-1436,113,-1306,66,-882,-89],[142,-1436,111,-1306,57,-883,64],[120,-1436,90,-1306,44,-882,114],[103,-1447,74,-1317,58,-900,36]],[[50,-1424,34,-1294,-5,-831,71],[50,-1436,34,-1306,-2,-855,109],[64,-1436,45,-1306,4,-851,130],[43,-1436,30,-1306,10,-845,11],[62,-1425,46,-1295,9,-846,108],[50,-1435,39,-1305,12,-845,41],[67,-1412,53,-1282,18,-835,55],[69,-1411,58,-1281,8,-824,79],[86,-1411,72,-1281,21,-830,134],[80,-1411,68,-1281,6,-831,133],[90,-1411,76,-1281,16,-827,106],[97,-1399,78,-1269,45,-827,63],[87,-1411,66,-1281,31,-829,127],[73,-1411,52,-1281,19,-832,123]],[[1,-1428,1,-1298,12,-826,-19],[-3,-1428,-3,-1298,-8,-818,-37],[-3,-1416,-3,-1286,11,-814,-24],[-3,-1416,-3,-1286,12,-811,-39],[9,-1416,7,-1286,17,-813,-16],[-3,-1416,-2,-1286,10,-801,-24],[9,-1416,9,-1286,17,-816,6],[9,-1415,10,-1285,17,-804,7],[9,-1415,11,-1285,27,-812,-5],[-6,-1404,0,-1274,8,-799,6],[-5,-1404,1,-1274,19,-803,-13],[-5,-1404,0,-1274,7,-801,-3],[-7,-1428,-4,-1298,17,-813,4],[-24,-1441,-17,-1311,-10,-822,-7]],[[-76,-1409,-54,-1279,-19,-844,-263],[-18,-1420,-10,-1290,40,-866,-129],[-72,-1409,-51,-1279,-22,-847,-264],[-72,-1420,-52,-1290,-25,-844,-195],[-32,-1419,-24,-1289,49,-846,-224],[-11,-1421,-9,-1291,49,-855,-150],[-74,-1419,-56,-1289,-23,-852,-77],[-66,-1382,-51,-1252,-20,-820,-96],[-87,-1371,-67,-1241,-35,-816,-100],[-22,-1382,-18,-1252,29,-814,-177],[-99,-1371,-75,-1241,-50,-825,-101],[-35,-1370,-27,-1240,48,-816,-136],[-74,-1370,-54,-1240,-22,-824,-110],[-72,-1370,-51,-1240,0,-810,-147]],[[-99,-1417,-70,-1287,-40,-859,-57],[-131,-1428,-93,-1298,-44,-869,15],[-106,-1417,-75,-1287,-39,-872,39],[-111,-1415,-80,-1285,-42,-867,46],[-116,-1415,-86,-1285,-58,-840,124],[-111,-1404,-85,-1274,-33,-847,70],[-130,-1416,-101,-1286,-46,-854,145],[-160,-1391,-126,-1261,-79,-841,53],[-177,-1390,-139,-1260,-105,-848,-81],[-164,-1391,-130,-1261,-87,-849,-53],[-168,-1390,-133,-1260,-91,-845,-58],[-160,-1390,-125,-1260,-89,-842,-33],[-152,-1403,-113,-1273,-79,-856,-48],[-128,-1392,-92,-1262,-51,-852,49]],[[-152,-1478,-110,-1348,-62,-912,-34],[-140,-1466,-102,-1336,-58,-906,-52],[-160,-1466,-117,-1336,-60,-900,-57],[-140,-1478,-102,-1348,-62,-899,-31],[-138,-1466,-103,-1336,-54,-901,-73],[-136,-1479,-103,-1349,-59,-911,-64],[-110,-1466,-86,-1336,-37,-905,-62],[-197,-1439,-154,-1309,-87,-884,-68],[-156,-1439,-124,-1309,-71,-884,-33],[-178,-1439,-142,-1309,-77,-885,-62],[-171,-1439,-137,-1309,-70,-884,-64],[-154,-1439,-121,-1309,-60,-888,-19],[-154,-1439,-116,-1309,-72,-883,-61],[-134,-1439,-99,-1309,-59,-883,-48]]]}
;

;
// Extracted from the pinned W30 bearing and gameplay inventories.
const FolioData={
 "revision": "Folio 1",
 "game": "b20984438ede8569a35fa4c9498ea1c5a3de2737",
 "control": "40526a8807c5ba90f74b7917e2fd897a44495e19",
 "actions": {
  "descent": {
   "id": "descent",
   "group": "One hand",
   "title": "Descending cut",
   "items": [
    "w1",
    "w0",
    "arming",
    "w15",
    "falchion",
    "w3",
    "w5"
   ],
   "beat": "Drop the edge from high guard."
  },
  "short": {
   "id": "short",
   "group": "One hand",
   "title": "Short cut",
   "items": [
    "w1",
    "w0",
    "arming",
    "w15",
    "falchion",
    "w3",
    "w5",
    "w14"
   ],
   "beat": "Drive from a bent elbow and arrest the blade early."
  },
  "sweep": {
   "id": "sweep",
   "group": "One hand",
   "title": "Sweeping slash",
   "items": [
    "w1",
    "w0",
    "arming",
    "w15",
    "falchion",
    "w3",
    "w5"
   ],
   "beat": "Rotate through a wide horizontal arc."
  },
  "backhand": {
   "id": "backhand",
   "group": "One hand",
   "title": "Backhand",
   "items": [
    "w1",
    "w0",
    "arming",
    "w15",
    "falchion",
    "w3",
    "w5",
    "rapier",
    "w14"
   ],
   "beat": "Reverse across the body from the far side."
  },
  "thrust": {
   "id": "thrust",
   "group": "One hand",
   "title": "Straight thrust",
   "items": [
    "w1",
    "arming",
    "w0",
    "w15",
    "falchion",
    "rapier"
   ],
   "beat": "Extend behind the point."
  },
  "lunge": {
   "id": "lunge",
   "group": "One hand",
   "title": "Rapier lunge",
   "items": [
    "rapier"
   ],
   "beat": "Carry the point forward on a passing step."
  },
  "stab": {
   "id": "stab",
   "group": "One hand",
   "title": "Dagger thrust",
   "items": [
    "w14",
    "w16"
   ],
   "beat": "Close distance with the hand tight to the body."
  },
  "cleave": {
   "id": "cleave",
   "group": "Two hands",
   "title": "Overhead cleave",
   "items": [
    "w2",
    "w4",
    "w6"
   ],
   "beat": "Keep the lower hand close through the downswing."
  },
  "heavySweep": {
   "id": "heavySweep",
   "group": "Two hands",
   "title": "Heavy sweep",
   "items": [
    "w2",
    "w4",
    "w6"
   ],
   "beat": "Lead with the hips and let the haft turn through both hands."
  },
  "halfThrust": {
   "id": "halfThrust",
   "group": "Two hands",
   "title": "Greatsword thrust",
   "items": [
    "w2"
   ],
   "beat": "Advance the point with both hands on the hilt."
  },
  "spear": {
   "id": "spear",
   "group": "Two hands",
   "title": "Pole thrust",
   "items": [
    "w7",
    "halberd",
    "w8"
   ],
   "beat": "Guide the point with the forward hand."
  },
  "polecut": {
   "id": "polecut",
   "group": "Two hands",
   "title": "Polearm sweep",
   "items": [
    "halberd",
    "w8"
   ],
   "beat": "Turn the long shaft across the body."
  },
  "bow": {
   "id": "bow",
   "group": "Ranged",
   "title": "Draw and loose",
   "items": [
    "w25",
    "w26"
   ],
   "beat": "Hold the bow hand through release and let the string return."
  },
  "crossbow": {
   "id": "crossbow",
   "group": "Ranged",
   "title": "Crossbow shot",
   "items": [
    "w27"
   ],
   "beat": "Brace the stock and level the rail before firing."
  },
  "throw": {
   "id": "throw",
   "group": "Ranged",
   "title": "Knife throw",
   "items": [
    "w16"
   ],
   "beat": "Open the hand and let the knife turn away."
  },
  "channel": {
   "id": "channel",
   "group": "Magic",
   "title": "Staff channel",
   "items": [
    "w9",
    "w10",
    "w11",
    "w12",
    "w8"
   ],
   "beat": "Lift and direct the focus between both hands."
  },
  "wand": {
   "id": "wand",
   "group": "Magic",
   "title": "Wand cast",
   "items": [
    "w13"
   ],
   "beat": "Snap the tip forward, then recover."
  },
  "book": {
   "id": "book",
   "group": "Magic",
   "title": "Spellbook invocation",
   "items": [
    "off-book"
   ],
   "beat": "Present the open pages with two hands."
  },
  "spell": {
   "id": "spell",
   "group": "Magic",
   "title": "Open-hand cast",
   "items": [
    "none"
   ],
   "beat": "Gather with both palms, then release from the leading hand."
  },
  "orb": {
   "id": "orb",
   "group": "Magic",
   "title": "Orb invocation",
   "items": [
    "off-orb"
   ],
   "beat": "Raise the focus in the left palm."
  },
  "block": {
   "id": "block",
   "group": "Guard & fists",
   "title": "Shield block",
   "items": [
    "shield-kite",
    "shield-wooden",
    "shield-iron",
    "shield-tower"
   ],
   "beat": "Bring the face across the upper body and absorb the blow."
  },
  "jab": {
   "id": "jab",
   "group": "Guard & fists",
   "title": "Lead jab",
   "items": [
    "none"
   ],
   "beat": "Strike straight from guard and snap back."
  },
  "cross": {
   "id": "cross",
   "group": "Guard & fists",
   "title": "Rear cross",
   "items": [
    "none"
   ],
   "beat": "Weight the lead foot and drive from the rear shoulder."
  },
  "fish": {
   "id": "fish",
   "group": "Field tools",
   "title": "Fishing cast",
   "items": [
    "rod"
   ],
   "beat": "Load the cane, release the line and guide the follow-through."
  },
  "hoe": {
   "id": "hoe",
   "group": "Field tools",
   "title": "Hoe stroke",
   "items": [
    "farm-hoe"
   ],
   "beat": "Pull down to the soil and recover."
  },
  "offer": {
   "id": "offer",
   "group": "Field tools",
   "title": "Crook and offer",
   "items": [
    "taming-crook"
   ],
   "beat": "Hold the crook steady while offering food."
  }
 },
 "items": {
  "w0": {
   "key": "w0",
   "title": "Tidegate Short Sword",
   "side": "R",
   "kind": "cut",
   "len": 131,
   "file": "object-w0.webp",
   "w": 96,
   "h": 354,
   "grip": [
    48,
    299
   ],
   "height": 297.44,
   "widthFactor": 1.09,
   "cm": 61,
   "measured": true,
   "variant": {
    "id": 0,
    "key": "w0",
    "name": "Short Sword",
    "discipline": "swords",
    "slot": "sword",
    "style": "swing"
   },
   "id": "gear/w0",
   "motion": [
    {
     "body": "Man",
     "n": 6196,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    },
    {
     "body": "Woman",
     "n": 6200,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    }
   ],
   "stow": false
  },
  "w1": {
   "key": "w1",
   "title": "Bellwarden Longsword",
   "side": "R",
   "kind": "cut",
   "len": 262,
   "file": "object-w1.webp",
   "w": 67,
   "h": 354,
   "grip": [
    33.5,
    309
   ],
   "height": 594.88,
   "widthFactor": 1.09,
   "cm": 122,
   "measured": true,
   "variant": {
    "id": 1,
    "key": "w1",
    "name": "Longsword",
    "discipline": "swords",
    "slot": "sword",
    "style": "swing"
   },
   "id": "gear/w1",
   "motion": [
    {
     "body": "Man",
     "n": 6204,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    },
    {
     "body": "Woman",
     "n": 6208,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    }
   ],
   "stow": false
  },
  "arming": {
   "key": "arming",
   "title": "Watchman’s Arming Sword",
   "side": "R",
   "kind": "cut",
   "len": 206,
   "id": "gear/arming",
   "name": "Watchman’s Arming Sword",
   "file": "sword.webp",
   "w": 258,
   "h": 1536,
   "grip": [
    144,
    1317
   ],
   "height": 490,
   "widthFactor": 1,
   "cm": 96,
   "measured": true,
   "variant": {
    "id": 28,
    "key": "arming",
    "name": "Watchman’s Arming Sword",
    "discipline": "swords",
    "slot": "sword",
    "style": "swing"
   },
   "motion": [
    {
     "body": "Man",
     "n": 6212,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    },
    {
     "body": "Woman",
     "n": 6216,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    }
   ],
   "stow": false
  },
  "w2": {
   "key": "w2",
   "title": "Breakwater Greatsword",
   "side": "R",
   "kind": "heavy",
   "len": 312,
   "file": "object-w2.webp",
   "w": 66,
   "h": 350,
   "grip": [
    32.5,
    275
   ],
   "height": 708.41,
   "widthFactor": 1,
   "cm": 154,
   "measured": true,
   "variant": {
    "id": 2,
    "key": "w2",
    "name": "Greatsword",
    "discipline": "swords",
    "slot": "long",
    "style": "swing"
   },
   "id": "gear/w2",
   "motion": [
    {
     "body": "Man",
     "n": 6220,
     "frames": 12,
     "ms": [
      138,
      99,
      81,
      76,
      116,
      65,
      46,
      46,
      58,
      85,
      112,
      128
     ],
     "ids": [
      "motion/two-hand"
     ],
     "part": "edge29",
     "action": "Two-hand strike"
    },
    {
     "body": "Woman",
     "n": 6224,
     "frames": 12,
     "ms": [
      138,
      99,
      81,
      76,
      116,
      65,
      46,
      46,
      58,
      85,
      112,
      128
     ],
     "ids": [
      "motion/two-hand"
     ],
     "part": "edge29",
     "action": "Two-hand strike"
    }
   ],
   "stow": true
  },
  "rapier": {
   "key": "rapier",
   "title": "Lantern Court Rapier",
   "side": "R",
   "kind": "thrust",
   "len": 241,
   "file": "object-rapier.webp",
   "w": 43,
   "h": 350,
   "grip": [
    21.5,
    299.5
   ],
   "height": 547.2,
   "widthFactor": 1.19,
   "cm": 112,
   "measured": true,
   "variant": {
    "id": 29,
    "key": "rapier",
    "name": "Lantern Court Rapier",
    "discipline": "fencing",
    "slot": "sword",
    "style": "thrust"
   },
   "id": "gear/rapier",
   "motion": [
    {
     "body": "Man",
     "n": 6228,
     "frames": 12,
     "ms": [
      96,
      67,
      63,
      56,
      76,
      45,
      35,
      40,
      81,
      69,
      86,
      98
     ],
     "ids": [
      "motion/thrust"
     ],
     "part": "edge29",
     "action": "Thrust"
    },
    {
     "body": "Woman",
     "n": 6232,
     "frames": 12,
     "ms": [
      96,
      67,
      63,
      56,
      76,
      45,
      35,
      40,
      81,
      69,
      86,
      98
     ],
     "ids": [
      "motion/thrust"
     ],
     "part": "edge29",
     "action": "Thrust"
    }
   ],
   "stow": false
  },
  "w15": {
   "key": "w15",
   "title": "Keelhook Cutlass",
   "side": "R",
   "kind": "cut",
   "len": 161,
   "file": "object-w15.webp",
   "w": 61,
   "h": 350,
   "grip": [
    28,
    295.5
   ],
   "height": 365.56,
   "widthFactor": 1.09,
   "cm": 75,
   "measured": true,
   "variant": {
    "id": 15,
    "key": "w15",
    "name": "Curved Blade",
    "discipline": "fencing",
    "slot": "sword",
    "style": "swing"
   },
   "id": "gear/w15",
   "motion": [
    {
     "body": "Man",
     "n": 6236,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    },
    {
     "body": "Woman",
     "n": 6240,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    }
   ],
   "stow": false
  },
  "falchion": {
   "key": "falchion",
   "title": "Orchard Falchion",
   "side": "R",
   "kind": "cut",
   "len": 181,
   "file": "object-falchion.webp",
   "w": 62,
   "h": 354,
   "grip": [
    28.5,
    314
   ],
   "height": 410.97,
   "widthFactor": 0.86,
   "cm": 84,
   "measured": true,
   "variant": {
    "id": 30,
    "key": "falchion",
    "name": "Orchard Falchion",
    "discipline": "swords",
    "slot": "sword",
    "style": "swing"
   },
   "id": "gear/falchion",
   "motion": [
    {
     "body": "Man",
     "n": 6244,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    },
    {
     "body": "Woman",
     "n": 6248,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    }
   ],
   "stow": false
  },
  "w14": {
   "key": "w14",
   "title": "Saltglass Dagger",
   "side": "R",
   "kind": "thrust",
   "len": 75,
   "id": "gear/w14",
   "name": "Saltglass Dagger",
   "file": "dagger.webp",
   "w": 360,
   "h": 1536,
   "grip": [
    191,
    1182
   ],
   "height": 284,
   "widthFactor": 1,
   "cm": 35,
   "measured": true,
   "variant": {
    "id": 14,
    "key": "w14",
    "name": "Dagger",
    "discipline": "fencing",
    "slot": "dagger",
    "style": "thrust"
   },
   "motion": [
    {
     "body": "Man",
     "n": 6252,
     "frames": 12,
     "ms": [
      96,
      67,
      63,
      56,
      76,
      45,
      35,
      40,
      81,
      69,
      86,
      98
     ],
     "ids": [
      "motion/thrust"
     ],
     "part": "edge29",
     "action": "Thrust"
    },
    {
     "body": "Woman",
     "n": 6256,
     "frames": 12,
     "ms": [
      96,
      67,
      63,
      56,
      76,
      45,
      35,
      40,
      81,
      69,
      86,
      98
     ],
     "ids": [
      "motion/thrust"
     ],
     "part": "edge29",
     "action": "Thrust"
    }
   ],
   "stow": false
  },
  "w3": {
   "key": "w3",
   "title": "Cooper’s Broad Axe",
   "side": "R",
   "kind": "cut",
   "len": 138,
   "id": "gear/w3",
   "name": "Cooper’s Broad Axe",
   "file": "axe.webp",
   "w": 525,
   "h": 1536,
   "grip": [
    350,
    779
   ],
   "height": 375,
   "widthFactor": 1,
   "cm": 64,
   "measured": true,
   "variant": {
    "id": 3,
    "key": "w3",
    "name": "Broad Axe",
    "discipline": "swords",
    "slot": "sword",
    "style": "swing"
   },
   "motion": [
    {
     "body": "Man",
     "n": 6260,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    },
    {
     "body": "Woman",
     "n": 6264,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    }
   ],
   "stow": false
  },
  "w4": {
   "key": "w4",
   "title": "Northpass Battle Axe",
   "side": "R",
   "kind": "heavy",
   "len": 232,
   "file": "object-w4.webp",
   "w": 46,
   "h": 205,
   "grip": [
    36,
    98.4
   ],
   "height": 526.76,
   "widthFactor": 1,
   "cm": 108,
   "measured": true,
   "variant": {
    "id": 4,
    "key": "w4",
    "name": "Battle Axe",
    "discipline": "swords",
    "slot": "long",
    "style": "swing"
   },
   "id": "gear/w4",
   "motion": [
    {
     "body": "Man",
     "n": 6268,
     "frames": 12,
     "ms": [
      138,
      99,
      81,
      76,
      116,
      65,
      46,
      46,
      58,
      85,
      112,
      128
     ],
     "ids": [
      "motion/two-hand"
     ],
     "part": "edge29",
     "action": "Two-hand strike"
    },
    {
     "body": "Woman",
     "n": 6272,
     "frames": 12,
     "ms": [
      138,
      99,
      81,
      76,
      116,
      65,
      46,
      46,
      58,
      85,
      112,
      128
     ],
     "ids": [
      "motion/two-hand"
     ],
     "part": "edge29",
     "action": "Two-hand strike"
    }
   ],
   "stow": true
  },
  "w5": {
   "key": "w5",
   "title": "Belfry Flanged Mace",
   "side": "R",
   "kind": "cut",
   "len": 133,
   "file": "object-w5.webp",
   "w": 40,
   "h": 209,
   "grip": [
    20,
    155
   ],
   "height": 301.98,
   "widthFactor": 1.39,
   "cm": 62,
   "measured": true,
   "variant": {
    "id": 5,
    "key": "w5",
    "name": "Flanged Mace",
    "discipline": "swords",
    "slot": "sword",
    "style": "swing"
   },
   "id": "gear/w5",
   "motion": [
    {
     "body": "Man",
     "n": 6276,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    },
    {
     "body": "Woman",
     "n": 6280,
     "frames": 12,
     "ms": [
      116,
      75,
      70,
      64,
      86,
      50,
      40,
      38,
      44,
      76,
      92,
      99
     ],
     "ids": [
      "motion/slash"
     ],
     "part": "edge29",
     "action": "One-hand cut"
    }
   ],
   "stow": false
  },
  "w6": {
   "key": "w6",
   "title": "Lockkeeper’s War Hammer",
   "side": "R",
   "kind": "heavy",
   "len": 194,
   "file": "object-w6.webp",
   "w": 36,
   "h": 205,
   "grip": [
    18,
    73.8
   ],
   "height": 440.48,
   "widthFactor": 1,
   "cm": 90,
   "measured": true,
   "variant": {
    "id": 6,
    "key": "w6",
    "name": "War Hammer",
    "discipline": "swords",
    "slot": "long",
    "style": "swing"
   },
   "id": "gear/w6",
   "motion": [
    {
     "body": "Man",
     "n": 6284,
     "frames": 12,
     "ms": [
      138,
      99,
      81,
      76,
      116,
      65,
      46,
      46,
      58,
      85,
      112,
      128
     ],
     "ids": [
      "motion/two-hand"
     ],
     "part": "edge29",
     "action": "Two-hand strike"
    },
    {
     "body": "Woman",
     "n": 6288,
     "frames": 12,
     "ms": [
      138,
      99,
      81,
      76,
      116,
      65,
      46,
      46,
      58,
      85,
      112,
      128
     ],
     "ids": [
      "motion/two-hand"
     ],
     "part": "edge29",
     "action": "Two-hand strike"
    }
   ],
   "stow": true
  },
  "w7": {
   "key": "w7",
   "title": "Ferryman’s Spear",
   "side": "R",
   "kind": "pole",
   "len": 441,
   "file": "object-w7.webp",
   "w": 18,
   "h": 354,
   "grip": [
    9.5,
    187.5
   ],
   "height": 936,
   "widthFactor": 1.13,
   "cm": 205,
   "measured": true,
   "variant": {
    "id": 7,
    "key": "w7",
    "name": "Spear",
    "discipline": "fencing",
    "slot": "long",
    "style": "thrust"
   },
   "id": "gear/w7",
   "motion": [
    {
     "body": "Man",
     "n": 6292,
     "frames": 7,
     "ms": [
      132,
      96,
      111,
      58,
      154,
      100,
      122
     ],
     "ids": [
      "motion/polearm"
     ],
     "part": "force29",
     "action": "Polearm strike"
    },
    {
     "body": "Woman",
     "n": 6296,
     "frames": 7,
     "ms": [
      132,
      96,
      111,
      58,
      154,
      100,
      122
     ],
     "ids": [
      "motion/polearm"
     ],
     "part": "force29",
     "action": "Polearm strike"
    }
   ],
   "stow": true
  },
  "halberd": {
   "key": "halberd",
   "title": "Beacon Halberd",
   "side": "R",
   "kind": "pole",
   "len": 450,
   "file": "object-halberd.webp",
   "w": 55,
   "h": 354,
   "grip": [
    30.5,
    187.5
   ],
   "height": 936,
   "widthFactor": 1.11,
   "cm": 218,
   "measured": true,
   "variant": {
    "id": 31,
    "key": "halberd",
    "name": "Beacon Halberd",
    "discipline": "fencing",
    "slot": "long",
    "style": "thrust"
   },
   "id": "gear/halberd",
   "motion": [
    {
     "body": "Man",
     "n": 6300,
     "frames": 12,
     "ms": [
      122,
      84,
      70,
      58,
      101,
      48,
      45,
      42,
      46,
      75,
      73,
      94
     ],
     "ids": [
      "motion/polearm"
     ],
     "part": "force29",
     "action": "Polearm strike"
    },
    {
     "body": "Woman",
     "n": 6304,
     "frames": 12,
     "ms": [
      122,
      84,
      70,
      58,
      101,
      48,
      45,
      42,
      46,
      75,
      73,
      94
     ],
     "ids": [
      "motion/polearm"
     ],
     "part": "force29",
     "action": "Polearm strike"
    }
   ],
   "stow": true
  },
  "w8": {
   "key": "w8",
   "title": "Wayfarer’s Quarterstaff",
   "side": "R",
   "kind": "pole",
   "len": 381,
   "id": "gear/w8",
   "name": "Wayfarer’s Quarterstaff",
   "file": "staff.webp",
   "w": 160,
   "h": 1536,
   "grip": [
    91,
    732
   ],
   "height": 962,
   "widthFactor": 0.68,
   "cm": 177,
   "measured": true,
   "variant": {
    "id": 8,
    "key": "w8",
    "name": "Quarterstaff",
    "discipline": "magery",
    "slot": "staff",
    "style": "swing"
   },
   "motion": [
    {
     "body": "Man",
     "n": 6308,
     "frames": 12,
     "ms": [
      122,
      84,
      70,
      58,
      101,
      48,
      45,
      42,
      46,
      75,
      73,
      94
     ],
     "ids": [
      "motion/polearm"
     ],
     "part": "force29",
     "action": "Polearm strike"
    },
    {
     "body": "Woman",
     "n": 6312,
     "frames": 12,
     "ms": [
      122,
      84,
      70,
      58,
      101,
      48,
      45,
      42,
      46,
      75,
      73,
      94
     ],
     "ids": [
      "motion/polearm"
     ],
     "part": "force29",
     "action": "Polearm strike"
    }
   ],
   "stow": true
  },
  "w9": {
   "key": "w9",
   "title": "Rootwake Oak Staff",
   "side": "R",
   "kind": "channel",
   "len": 361,
   "file": "object-w9.webp",
   "w": 48,
   "h": 354,
   "grip": [
    23,
    187.5
   ],
   "height": 819.66,
   "widthFactor": 1.21,
   "cm": 168,
   "measured": true,
   "variant": {
    "id": 9,
    "key": "w9",
    "name": "Oak Staff",
    "discipline": "magery",
    "slot": "staff",
    "style": "cast"
   },
   "id": "gear/w9",
   "motion": [
    {
     "body": "Man",
     "n": 6316,
     "frames": 12,
     "ms": [
      150,
      97,
      97,
      99,
      123,
      89,
      72,
      108,
      103,
      85,
      89,
      99
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Staff invocation"
    },
    {
     "body": "Woman",
     "n": 6320,
     "frames": 12,
     "ms": [
      150,
      97,
      97,
      99,
      123,
      89,
      72,
      108,
      103,
      85,
      89,
      99
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Staff invocation"
    }
   ],
   "stow": true
  },
  "w10": {
   "key": "w10",
   "title": "Prism Sounding Staff",
   "side": "R",
   "kind": "channel",
   "len": 368,
   "file": "object-w10.webp",
   "w": 35,
   "h": 354,
   "grip": [
    17.5,
    187.5
   ],
   "height": 835.56,
   "widthFactor": 1.06,
   "cm": 171,
   "measured": true,
   "variant": {
    "id": 10,
    "key": "w10",
    "name": "Crystal Staff",
    "discipline": "magery",
    "slot": "staff",
    "style": "cast"
   },
   "id": "gear/w10",
   "motion": [
    {
     "body": "Man",
     "n": 6324,
     "frames": 12,
     "ms": [
      150,
      97,
      97,
      99,
      123,
      89,
      72,
      108,
      103,
      85,
      89,
      99
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Staff invocation"
    },
    {
     "body": "Woman",
     "n": 6328,
     "frames": 12,
     "ms": [
      150,
      97,
      97,
      99,
      123,
      89,
      72,
      108,
      103,
      85,
      89,
      99
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Staff invocation"
    }
   ],
   "stow": true
  },
  "w11": {
   "key": "w11",
   "title": "Whitecap Bone Staff",
   "side": "R",
   "kind": "channel",
   "len": 348,
   "file": "object-w11.webp",
   "w": 49,
   "h": 354,
   "grip": [
    24.5,
    187.5
   ],
   "height": 790.14,
   "widthFactor": 0.77,
   "cm": 162,
   "measured": true,
   "variant": {
    "id": 11,
    "key": "w11",
    "name": "Bone Staff",
    "discipline": "magery",
    "slot": "staff",
    "style": "cast"
   },
   "id": "gear/w11",
   "motion": [
    {
     "body": "Man",
     "n": 6332,
     "frames": 12,
     "ms": [
      150,
      97,
      97,
      99,
      123,
      89,
      72,
      108,
      103,
      85,
      89,
      99
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Staff invocation"
    },
    {
     "body": "Woman",
     "n": 6336,
     "frames": 12,
     "ms": [
      150,
      97,
      97,
      99,
      123,
      89,
      72,
      108,
      103,
      85,
      89,
      99
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Staff invocation"
    }
   ],
   "stow": true
  },
  "w12": {
   "key": "w12",
   "title": "Furnace Iron Staff",
   "side": "R",
   "kind": "channel",
   "len": 363,
   "file": "object-w12.webp",
   "w": 31,
   "h": 354,
   "grip": [
    16,
    187.5
   ],
   "height": 824.2,
   "widthFactor": 0.96,
   "cm": 169,
   "measured": true,
   "variant": {
    "id": 12,
    "key": "w12",
    "name": "Iron Staff",
    "discipline": "magery",
    "slot": "staff",
    "style": "cast"
   },
   "id": "gear/w12",
   "motion": [
    {
     "body": "Man",
     "n": 6340,
     "frames": 12,
     "ms": [
      150,
      97,
      97,
      99,
      123,
      89,
      72,
      108,
      103,
      85,
      89,
      99
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Staff invocation"
    },
    {
     "body": "Woman",
     "n": 6344,
     "frames": 12,
     "ms": [
      150,
      97,
      97,
      99,
      123,
      89,
      72,
      108,
      103,
      85,
      89,
      99
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Staff invocation"
    }
   ],
   "stow": true
  },
  "w13": {
   "key": "w13",
   "title": "Starling Wand",
   "side": "R",
   "kind": "cast",
   "len": 73,
   "file": "object-w13.webp",
   "w": 18,
   "h": 204,
   "grip": [
    9.5,
    161.16
   ],
   "height": 165.75,
   "widthFactor": 1,
   "cm": 34,
   "measured": true,
   "variant": {
    "id": 13,
    "key": "w13",
    "name": "Wand",
    "discipline": "magery",
    "slot": "dagger",
    "style": "cast"
   },
   "id": "gear/w13",
   "motion": [
    {
     "body": "Man",
     "n": 6348,
     "frames": 12,
     "ms": [
      125,
      88,
      86,
      72,
      121,
      56,
      46,
      68,
      104,
      88,
      96,
      117
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "edge29",
     "action": "Wand cast"
    },
    {
     "body": "Woman",
     "n": 6352,
     "frames": 12,
     "ms": [
      125,
      88,
      86,
      72,
      121,
      56,
      46,
      68,
      104,
      88,
      96,
      117
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "edge29",
     "action": "Wand cast"
    }
   ],
   "stow": false
  },
  "w25": {
   "key": "w25",
   "title": "Reedbank Short Bow",
   "side": "R",
   "kind": "bow",
   "len": 260,
   "id": "gear/w25",
   "name": "Reedbank Short Bow",
   "file": "bow.webp",
   "w": 281,
   "h": 1536,
   "grip": [
    110,
    752
   ],
   "height": 588,
   "widthFactor": 0.87,
   "cm": 121,
   "measured": true,
   "variant": {
    "id": 25,
    "key": "w25",
    "name": "Short Bow",
    "discipline": "archery",
    "slot": "bow",
    "style": "thrust"
   },
   "motion": [
    {
     "body": "Man",
     "n": 6356,
     "frames": 11,
     "ms": [
      156,
      102,
      105,
      113,
      165,
      58,
      45,
      90,
      94,
      125,
      108
     ],
     "ids": [
      "motion/bow"
     ],
     "part": "range29",
     "action": "Draw and loose"
    },
    {
     "body": "Woman",
     "n": 6360,
     "frames": 11,
     "ms": [
      156,
      102,
      105,
      113,
      165,
      58,
      45,
      90,
      94,
      125,
      108
     ],
     "ids": [
      "motion/bow"
     ],
     "part": "range29",
     "action": "Draw and loose"
    }
   ],
   "stow": true
  },
  "w26": {
   "key": "w26",
   "title": "Northwind Longbow",
   "side": "R",
   "kind": "bow",
   "len": 378,
   "file": "object-w26.webp",
   "w": 37,
   "h": 205,
   "grip": [
    6,
    110.7
   ],
   "height": 858.26,
   "widthFactor": 1,
   "cm": 176,
   "measured": true,
   "variant": {
    "id": 26,
    "key": "w26",
    "name": "Longbow",
    "discipline": "archery",
    "slot": "bow",
    "style": "thrust"
   },
   "id": "gear/w26",
   "motion": [
    {
     "body": "Man",
     "n": 6364,
     "frames": 11,
     "ms": [
      182,
      134,
      139,
      144,
      206,
      65,
      52,
      96,
      104,
      135,
      130
     ],
     "ids": [
      "motion/bow"
     ],
     "part": "range29",
     "action": "Draw and loose"
    },
    {
     "body": "Woman",
     "n": 6368,
     "frames": 11,
     "ms": [
      182,
      134,
      139,
      144,
      206,
      65,
      52,
      96,
      104,
      135,
      130
     ],
     "ids": [
      "motion/bow"
     ],
     "part": "range29",
     "action": "Draw and loose"
    }
   ],
   "stow": true
  },
  "w27": {
   "key": "w27",
   "title": "Gatelock Crossbow",
   "side": "R",
   "kind": "crossbow",
   "len": 168,
   "file": "object-w27.webp",
   "w": 190,
   "h": 205,
   "grip": [
    95,
    180.4
   ],
   "height": 381.45,
   "widthFactor": 1,
   "cm": 78,
   "measured": true,
   "variant": {
    "id": 27,
    "key": "w27",
    "name": "Crossbow",
    "discipline": "archery",
    "slot": "bow",
    "style": "thrust"
   },
   "id": "gear/w27",
   "motion": [
    {
     "body": "Man",
     "n": 6372,
     "frames": 11,
     "ms": [
      180,
      139,
      110,
      124,
      232,
      62,
      52,
      108,
      121,
      140,
      128
     ],
     "ids": [
      "motion/crossbow"
     ],
     "part": "range29",
     "action": "Aim and shoot"
    },
    {
     "body": "Woman",
     "n": 6376,
     "frames": 11,
     "ms": [
      180,
      139,
      110,
      124,
      232,
      62,
      52,
      108,
      121,
      140,
      128
     ],
     "ids": [
      "motion/crossbow"
     ],
     "part": "range29",
     "action": "Aim and shoot"
    }
   ],
   "stow": true
  },
  "w16": {
   "key": "w16",
   "title": "Redfin Throwing Knives",
   "side": "R",
   "kind": "throw",
   "len": 52,
   "file": "object-w16.webp",
   "w": 47,
   "h": 205,
   "grip": [
    23,
    161.95
   ],
   "height": 118.07,
   "widthFactor": 1,
   "cm": 24,
   "measured": true,
   "variant": {
    "id": 16,
    "key": "w16",
    "name": "Throwing Knives",
    "discipline": "fencing",
    "slot": "dagger",
    "style": "thrust"
   },
   "id": "gear/w16",
   "motion": [
    {
     "body": "Man",
     "n": 6380,
     "frames": 12,
     "ms": [
      101,
      61,
      52,
      48,
      62,
      41,
      38,
      46,
      53,
      59,
      75,
      102
     ],
     "ids": [
      "motion/throw"
     ],
     "part": "edge29",
     "action": "Thrown release"
    },
    {
     "body": "Woman",
     "n": 6384,
     "frames": 12,
     "ms": [
      101,
      61,
      52,
      48,
      62,
      41,
      38,
      46,
      53,
      59,
      75,
      102
     ],
     "ids": [
      "motion/throw"
     ],
     "part": "edge29",
     "action": "Thrown release"
    }
   ],
   "stow": false
  },
  "farm-hoe": {
   "key": "farm-hoe",
   "title": "Hoe",
   "side": "R",
   "kind": "hoe",
   "len": 315,
   "file": "object-farm-hoe.webp",
   "w": 48,
   "h": 500,
   "grip": [
    38.8,
    268
   ],
   "height": 715.22,
   "widthFactor": 1.41,
   "cm": 146,
   "measured": false,
   "variant": null,
   "id": "gear/farm-hoe",
   "motion": [
    {
     "body": "Man",
     "n": 6388,
     "frames": 8,
     "ms": [
      160,
      110,
      74,
      59,
      149,
      117,
      94,
      140
     ],
     "ids": [
      "motion/work"
     ],
     "part": "force29",
     "action": "Till soil"
    },
    {
     "body": "Woman",
     "n": 6392,
     "frames": 8,
     "ms": [
      160,
      110,
      74,
      59,
      149,
      117,
      94,
      140
     ],
     "ids": [
      "motion/work"
     ],
     "part": "force29",
     "action": "Till soil"
    }
   ],
   "stow": false
  },
  "taming-crook": {
   "key": "taming-crook",
   "title": "Shepherd’s crook",
   "side": "R",
   "kind": "offer",
   "len": 376,
   "file": "object-taming-crook.webp",
   "w": 50,
   "h": 500,
   "grip": [
    8.5,
    228
   ],
   "height": 853.72,
   "widthFactor": 1.38,
   "cm": 176,
   "measured": false,
   "variant": null,
   "id": "gear/taming-crook",
   "motion": [
    {
     "body": "Man",
     "n": 6396,
     "frames": 12,
     "ms": [
      155,
      102,
      108,
      118,
      127,
      99,
      88,
      144,
      105,
      120,
      90,
      110
     ],
     "ids": [
      "motion/work"
     ],
     "part": "force29",
     "action": "Guide animal"
    },
    {
     "body": "Woman",
     "n": 6400,
     "frames": 12,
     "ms": [
      155,
      102,
      108,
      118,
      127,
      99,
      88,
      144,
      105,
      120,
      90,
      110
     ],
     "ids": [
      "motion/work"
     ],
     "part": "force29",
     "action": "Guide animal"
    }
   ],
   "stow": false
  },
  "shield-wooden": {
   "key": "shield-wooden",
   "title": "Tidewood Round Shield",
   "side": "L",
   "kind": "block",
   "len": 126,
   "id": "gear/shield-wooden",
   "name": "Tidewood Round Shield",
   "file": "shield.webp",
   "w": 448,
   "h": 600,
   "grip": [
    240.5,
    293.5
   ],
   "height": 300,
   "views": [
    {
     "file": "rim-shield-wooden-0.webp",
     "w": 100,
     "h": 120
    },
    {
     "file": "rim-shield-wooden-1.webp",
     "w": 114,
     "h": 120
    },
    {
     "file": "rim-shield-wooden-2.webp",
     "w": 66,
     "h": 120
    },
    {
     "file": "rim-shield-wooden-3.webp",
     "w": 30,
     "h": 120
    },
    {
     "file": "rim-shield-wooden-4.webp",
     "w": 100,
     "h": 120
    }
   ],
   "cm": 60,
   "measured": true,
   "variant": null,
   "motion": [
    {
     "body": "Man",
     "n": 6404,
     "frames": 8,
     "ms": [
      160,
      139,
      118,
      92,
      149,
      118,
      135,
      155
     ],
     "ids": [
      "motion/block"
     ],
     "part": "shield29",
     "action": "Shield brace"
    },
    {
     "body": "Woman",
     "n": 6408,
     "frames": 8,
     "ms": [
      160,
      139,
      118,
      92,
      149,
      118,
      135,
      155
     ],
     "ids": [
      "motion/block"
     ],
     "part": "shield29",
     "action": "Shield brace"
    }
   ],
   "stow": false
  },
  "shield-iron": {
   "key": "shield-iron",
   "title": "Fluted Iron Shield",
   "side": "L",
   "kind": "block",
   "len": 92,
   "file": "object-shield-iron.webp",
   "w": 63,
   "h": 64,
   "grip": [
    31.5,
    33.92
   ],
   "height": 208.89,
   "widthFactor": 1,
   "views": [
    {
     "file": "rim-shield-iron-0.webp",
     "w": 76,
     "h": 88
    },
    {
     "file": "rim-shield-iron-1.webp",
     "w": 85,
     "h": 88
    },
    {
     "file": "rim-shield-iron-2.webp",
     "w": 50,
     "h": 88
    },
    {
     "file": "rim-shield-iron-3.webp",
     "w": 28,
     "h": 88
    },
    {
     "file": "rim-shield-iron-4.webp",
     "w": 76,
     "h": 88
    }
   ],
   "cm": 44,
   "measured": true,
   "variant": null,
   "id": "gear/shield-iron",
   "motion": [
    {
     "body": "Man",
     "n": 6412,
     "frames": 8,
     "ms": [
      160,
      139,
      118,
      92,
      149,
      118,
      135,
      155
     ],
     "ids": [
      "motion/block"
     ],
     "part": "shield29",
     "action": "Shield brace"
    },
    {
     "body": "Woman",
     "n": 6416,
     "frames": 8,
     "ms": [
      160,
      139,
      118,
      92,
      149,
      118,
      135,
      155
     ],
     "ids": [
      "motion/block"
     ],
     "part": "shield29",
     "action": "Shield brace"
    }
   ],
   "stow": false
  },
  "shield-kite": {
   "key": "shield-kite",
   "title": "Beacon Kite Shield",
   "side": "L",
   "kind": "block",
   "len": 183,
   "file": "object-shield-kite.webp",
   "w": 71,
   "h": 126,
   "grip": [
    35.5,
    66.78
   ],
   "height": 415.51,
   "widthFactor": 1,
   "views": [
    {
     "file": "rim-shield-kite-0.webp",
     "w": 85,
     "h": 174
    },
    {
     "file": "rim-shield-kite-1.webp",
     "w": 97,
     "h": 174
    },
    {
     "file": "rim-shield-kite-2.webp",
     "w": 56,
     "h": 174
    },
    {
     "file": "rim-shield-kite-3.webp",
     "w": 27,
     "h": 174
    },
    {
     "file": "rim-shield-kite-4.webp",
     "w": 85,
     "h": 174
    }
   ],
   "cm": 87,
   "measured": true,
   "variant": null,
   "id": "gear/shield-kite",
   "motion": [
    {
     "body": "Man",
     "n": 6420,
     "frames": 8,
     "ms": [
      160,
      139,
      118,
      92,
      149,
      118,
      135,
      155
     ],
     "ids": [
      "motion/block"
     ],
     "part": "shield29",
     "action": "Shield brace"
    },
    {
     "body": "Woman",
     "n": 6424,
     "frames": 8,
     "ms": [
      160,
      139,
      118,
      92,
      149,
      118,
      135,
      155
     ],
     "ids": [
      "motion/block"
     ],
     "part": "shield29",
     "action": "Shield brace"
    }
   ],
   "stow": false
  },
  "shield-tower": {
   "key": "shield-tower",
   "title": "Red Tower Shield",
   "side": "L",
   "kind": "block",
   "len": 235,
   "file": "object-shield-tower.webp",
   "w": 88,
   "h": 162,
   "grip": [
    44,
    85.86
   ],
   "height": 533.57,
   "widthFactor": 1,
   "views": [
    {
     "file": "rim-shield-tower-0.webp",
     "w": 98,
     "h": 210
    },
    {
     "file": "rim-shield-tower-1.webp",
     "w": 112,
     "h": 210
    },
    {
     "file": "rim-shield-tower-2.webp",
     "w": 65,
     "h": 210
    },
    {
     "file": "rim-shield-tower-3.webp",
     "w": 30,
     "h": 210
    },
    {
     "file": "rim-shield-tower-4.webp",
     "w": 98,
     "h": 210
    }
   ],
   "cm": 112,
   "measured": true,
   "variant": null,
   "id": "gear/shield-tower",
   "motion": [
    {
     "body": "Man",
     "n": 6428,
     "frames": 8,
     "ms": [
      160,
      139,
      118,
      92,
      149,
      118,
      135,
      155
     ],
     "ids": [
      "motion/block"
     ],
     "part": "shield29",
     "action": "Shield brace"
    },
    {
     "body": "Woman",
     "n": 6432,
     "frames": 8,
     "ms": [
      160,
      139,
      118,
      92,
      149,
      118,
      135,
      155
     ],
     "ids": [
      "motion/block"
     ],
     "part": "shield29",
     "action": "Shield brace"
    }
   ],
   "stow": false
  },
  "off-book": {
   "key": "off-book",
   "title": "Spellbook",
   "side": "L",
   "kind": "read",
   "len": 50.4,
   "id": "gear/off-book",
   "name": "Spellbook",
   "file": "book.webp",
   "w": 1059,
   "h": 192,
   "grip": [
    528.5,
    186
   ],
   "height": 39,
   "cm": 36,
   "measured": false,
   "variant": null,
   "motion": [
    {
     "body": "Man",
     "n": 6436,
     "frames": 8,
     "ms": [
      201,
      172,
      181,
      198,
      200,
      174,
      174,
      164
     ],
     "ids": [
      "motion/read"
     ],
     "part": "force29",
     "action": "Read book"
    },
    {
     "body": "Woman",
     "n": 6441,
     "frames": 8,
     "ms": [
      201,
      172,
      181,
      198,
      200,
      174,
      174,
      164
     ],
     "ids": [
      "motion/read"
     ],
     "part": "force29",
     "action": "Read book"
    }
   ],
   "stow": false
  },
  "off-orb": {
   "key": "off-orb",
   "title": "Glass Orb",
   "side": "L",
   "kind": "orb",
   "len": 49.199999999999996,
   "id": "gear/off-orb",
   "name": "Glass Orb",
   "file": "orb.webp",
   "w": 201,
   "h": 204,
   "grip": [
    101,
    202
   ],
   "height": 102,
   "cm": 20,
   "measured": false,
   "variant": null,
   "motion": [
    {
     "body": "Man",
     "n": 6446,
     "frames": 8,
     "ms": [
      197,
      121,
      155,
      109,
      193,
      122,
      172,
      164
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Orb invocation"
    },
    {
     "body": "Woman",
     "n": 6450,
     "frames": 8,
     "ms": [
      197,
      121,
      155,
      109,
      193,
      122,
      172,
      164
     ],
     "ids": [
      "motion/cast"
     ],
     "part": "force29",
     "action": "Orb invocation"
    }
   ],
   "stow": false
  },
  "rod": {
   "key": "rod",
   "title": "Split-cane fishing rod",
   "kind": "fish",
   "side": "R",
   "len": 394,
   "file": "rod.webp",
   "w": 66,
   "h": 543,
   "grip": [
    18,
    489
   ],
   "height": 904,
   "cm": 214,
   "measured": false,
   "variant": null,
   "id": "motion/fishing-rod-cast",
   "motion": [
    {
     "body": "Man",
     "n": 6454,
     "frames": 8,
     "ms": [
      161,
      128,
      93,
      163,
      75,
      134,
      195,
      145
     ],
     "ids": [
      "pole/starter-pole"
     ],
     "part": "force29",
     "action": "Fishing cast"
    },
    {
     "body": "Woman",
     "n": 6458,
     "frames": 8,
     "ms": [
      161,
      128,
      93,
      163,
      75,
      134,
      195,
      145
     ],
     "ids": [
      "pole/starter-pole"
     ],
     "part": "force29",
     "action": "Fishing cast"
    }
   ],
   "stow": false
  }
 },
 "variants": [
  {
   "id": 0,
   "key": "w0",
   "name": "Short Sword",
   "discipline": "swords",
   "slot": "sword",
   "style": "swing"
  },
  {
   "id": 1,
   "key": "w1",
   "name": "Longsword",
   "discipline": "swords",
   "slot": "sword",
   "style": "swing"
  },
  {
   "id": 2,
   "key": "w2",
   "name": "Greatsword",
   "discipline": "swords",
   "slot": "long",
   "style": "swing"
  },
  {
   "id": 3,
   "key": "w3",
   "name": "Broad Axe",
   "discipline": "swords",
   "slot": "sword",
   "style": "swing"
  },
  {
   "id": 4,
   "key": "w4",
   "name": "Battle Axe",
   "discipline": "swords",
   "slot": "long",
   "style": "swing"
  },
  {
   "id": 5,
   "key": "w5",
   "name": "Flanged Mace",
   "discipline": "swords",
   "slot": "sword",
   "style": "swing"
  },
  {
   "id": 6,
   "key": "w6",
   "name": "War Hammer",
   "discipline": "swords",
   "slot": "long",
   "style": "swing"
  },
  {
   "id": 14,
   "key": "w14",
   "name": "Dagger",
   "discipline": "fencing",
   "slot": "dagger",
   "style": "thrust"
  },
  {
   "id": 15,
   "key": "w15",
   "name": "Curved Blade",
   "discipline": "fencing",
   "slot": "sword",
   "style": "swing"
  },
  {
   "id": 16,
   "key": "w16",
   "name": "Throwing Knives",
   "discipline": "fencing",
   "slot": "dagger",
   "style": "thrust"
  },
  {
   "id": 7,
   "key": "w7",
   "name": "Spear",
   "discipline": "fencing",
   "slot": "long",
   "style": "thrust"
  },
  {
   "id": 28,
   "key": "arming",
   "name": "Watchman’s Arming Sword",
   "discipline": "swords",
   "slot": "sword",
   "style": "swing"
  },
  {
   "id": 29,
   "key": "rapier",
   "name": "Lantern Court Rapier",
   "discipline": "fencing",
   "slot": "sword",
   "style": "thrust"
  },
  {
   "id": 30,
   "key": "falchion",
   "name": "Orchard Falchion",
   "discipline": "swords",
   "slot": "sword",
   "style": "swing"
  },
  {
   "id": 31,
   "key": "halberd",
   "name": "Beacon Halberd",
   "discipline": "fencing",
   "slot": "long",
   "style": "thrust"
  },
  {
   "id": 25,
   "key": "w25",
   "name": "Short Bow",
   "discipline": "archery",
   "slot": "bow",
   "style": "thrust"
  },
  {
   "id": 26,
   "key": "w26",
   "name": "Longbow",
   "discipline": "archery",
   "slot": "bow",
   "style": "thrust"
  },
  {
   "id": 27,
   "key": "w27",
   "name": "Crossbow",
   "discipline": "archery",
   "slot": "bow",
   "style": "thrust"
  },
  {
   "id": 9,
   "key": "w9",
   "name": "Oak Staff",
   "discipline": "magery",
   "slot": "staff",
   "style": "cast"
  },
  {
   "id": 8,
   "key": "w8",
   "name": "Quarterstaff",
   "discipline": "magery",
   "slot": "staff",
   "style": "swing"
  },
  {
   "id": 13,
   "key": "w13",
   "name": "Wand",
   "discipline": "magery",
   "slot": "dagger",
   "style": "cast"
  },
  {
   "id": 11,
   "key": "w11",
   "name": "Bone Staff",
   "discipline": "magery",
   "slot": "staff",
   "style": "cast"
  },
  {
   "id": 10,
   "key": "w10",
   "name": "Crystal Staff",
   "discipline": "magery",
   "slot": "staff",
   "style": "cast"
  },
  {
   "id": 12,
   "key": "w12",
   "name": "Iron Staff",
   "discipline": "magery",
   "slot": "staff",
   "style": "cast"
  }
 ],
 "skills": [
  {
   "id": "basic.swords",
   "discipline": "swords",
   "name": "Attack",
   "target": "enemy",
   "effect": "damage",
   "description": "Strike with your equipped weapon."
  },
  {
   "id": "basic.fencing",
   "discipline": "fencing",
   "name": "Attack",
   "target": "enemy",
   "effect": "damage",
   "description": "Strike with your equipped weapon."
  },
  {
   "id": "basic.archery",
   "discipline": "archery",
   "name": "Attack",
   "target": "enemy",
   "effect": "damage",
   "description": "Strike with your equipped weapon."
  },
  {
   "id": "basic.magery",
   "discipline": "magery",
   "name": "Spark",
   "target": "enemy",
   "effect": "damage",
   "description": "Cast a small spark at the enemy."
  },
  {
   "id": "swords.cross-cut",
   "discipline": "swords",
   "name": "Cross Cut",
   "target": "enemy",
   "effect": "burst",
   "description": "Put your weight behind a heavy cut."
  },
  {
   "id": "swords.guard-break",
   "discipline": "swords",
   "name": "Guard Break",
   "target": "enemy",
   "effect": "expose",
   "description": "Open the enemy’s guard so your next hit deals more damage."
  },
  {
   "id": "swords.hamstring",
   "discipline": "swords",
   "name": "Hamstring",
   "target": "enemy",
   "effect": "slow",
   "description": "Cut low to slow the enemy’s movement."
  },
  {
   "id": "swords.pommel-strike",
   "discipline": "swords",
   "name": "Pommel Strike",
   "target": "enemy",
   "effect": "interrupt",
   "description": "Strike with the hilt to interrupt the enemy’s next attack."
  },
  {
   "id": "swords.iron-guard",
   "discipline": "swords",
   "name": "Iron Guard",
   "target": "self",
   "effect": "defend",
   "description": "Brace for the next blow."
  },
  {
   "id": "swords.long-cut",
   "discipline": "swords",
   "name": "Long Cut",
   "target": "enemy",
   "effect": "lunge",
   "description": "Step into range with a long cut."
  },
  {
   "id": "swords.armor-shear",
   "discipline": "swords",
   "name": "Armor Shear",
   "target": "enemy",
   "effect": "pierce",
   "description": "Drive the edge through a gap in the enemy’s armor."
  },
  {
   "id": "swords.rending-cut",
   "discipline": "swords",
   "name": "Rending Cut",
   "target": "enemy",
   "effect": "bleed",
   "description": "Leave a wound that continues to deal damage."
  },
  {
   "id": "swords.final-stroke",
   "discipline": "swords",
   "name": "Final Stroke",
   "target": "enemy",
   "effect": "burst",
   "description": "Commit to a powerful blow with a long recovery."
  },
  {
   "id": "swords.kingsfall",
   "discipline": "swords",
   "name": "Kingsfall",
   "target": "enemy",
   "effect": "pierce",
   "description": "Deliver a heavy strike through the enemy’s armor."
  },
  {
   "id": "fencing.stop-thrust",
   "discipline": "fencing",
   "name": "Stop Thrust",
   "target": "enemy",
   "effect": "precision",
   "description": "Set a quick, accurate point against an approaching enemy."
  },
  {
   "id": "fencing.drawn-point",
   "discipline": "fencing",
   "name": "Drawn Point",
   "target": "enemy",
   "effect": "bleed",
   "description": "Draw the point across the enemy to leave a bleeding wound."
  },
  {
   "id": "fencing.bind",
   "discipline": "fencing",
   "name": "Bind",
   "target": "enemy",
   "effect": "slow",
   "description": "Catch the enemy off balance and slow their movement."
  },
  {
   "id": "fencing.riposte",
   "discipline": "fencing",
   "name": "Riposte",
   "target": "self",
   "effect": "riposte",
   "description": "Prepare to answer the next blow with a counterstrike."
  },
  {
   "id": "fencing.passata",
   "discipline": "fencing",
   "name": "Passata",
   "target": "enemy",
   "effect": "lunge",
   "description": "Pass forward into a thrust from beyond ordinary reach."
  },
  {
   "id": "fencing.disengage",
   "discipline": "fencing",
   "name": "Disengage",
   "target": "enemy",
   "effect": "expose",
   "description": "Circle the enemy’s guard and leave an opening for your next hit."
  },
  {
   "id": "fencing.needle-point",
   "discipline": "fencing",
   "name": "Needle Point",
   "target": "enemy",
   "effect": "pierce",
   "description": "Pick a narrow opening in the enemy’s armor."
  },
  {
   "id": "fencing.beat-and-thrust",
   "discipline": "fencing",
   "name": "Beat and Thrust",
   "target": "enemy",
   "effect": "interrupt",
   "description": "Knock the enemy’s attack aside as you thrust."
  },
  {
   "id": "fencing.redouble",
   "discipline": "fencing",
   "name": "Redouble",
   "target": "enemy",
   "effect": "burst",
   "description": "Press the enemy with a renewed thrust."
  },
  {
   "id": "fencing.mirror-riposte",
   "discipline": "fencing",
   "name": "Mirror Riposte",
   "target": "self",
   "effect": "riposte",
   "description": "Prepare a stronger counterstrike against the next blow."
  },
  {
   "id": "archery.true-shot",
   "discipline": "archery",
   "name": "True Shot",
   "target": "enemy",
   "effect": "precision",
   "description": "Take a careful shot from beyond ordinary bow range."
  },
  {
   "id": "archery.pinning-shot",
   "discipline": "archery",
   "name": "Pinning Shot",
   "target": "enemy",
   "effect": "slow",
   "description": "Land a shot that slows the enemy."
  },
  {
   "id": "archery.bodkin",
   "discipline": "archery",
   "name": "Bodkin",
   "target": "enemy",
   "effect": "pierce",
   "description": "Drive a narrow arrow through armor."
  },
  {
   "id": "archery.broadhead",
   "discipline": "archery",
   "name": "Broadhead",
   "target": "enemy",
   "effect": "bleed",
   "description": "Use a broad arrowhead to leave a bleeding wound."
  },
  {
   "id": "archery.knee-shot",
   "discipline": "archery",
   "name": "Knee Shot",
   "target": "enemy",
   "effect": "interrupt",
   "description": "Interrupt an enemy’s next attack with a low shot."
  },
  {
   "id": "archery.split-fletch",
   "discipline": "archery",
   "name": "Split Fletch",
   "target": "enemy",
   "effect": "expose",
   "description": "Force the enemy to expose a weak point to your next hit."
  },
  {
   "id": "archery.full-draw",
   "discipline": "archery",
   "name": "Full Draw",
   "target": "enemy",
   "effect": "burst",
   "description": "Hold the bow at full draw for a heavier hit."
  },
  {
   "id": "archery.far-shot",
   "discipline": "archery",
   "name": "Far Shot",
   "target": "enemy",
   "effect": "precision",
   "description": "Land an accurate shot from the far edge of range."
  },
  {
   "id": "archery.siege-shot",
   "discipline": "archery",
   "name": "Siege Shot",
   "target": "enemy",
   "effect": "pierce",
   "description": "Drive a heavy arrow through the enemy’s armor."
  },
  {
   "id": "archery.gale-shot",
   "discipline": "archery",
   "name": "Gale Shot",
   "target": "enemy",
   "effect": "precision",
   "description": "Land a powerful, accurate shot from long range."
  },
  {
   "id": "magery.frost-dart",
   "discipline": "magery",
   "name": "Frost Dart",
   "target": "enemy",
   "effect": "slow",
   "description": "Chill the enemy to slow their movement."
  },
  {
   "id": "magery.healing",
   "discipline": "magery",
   "name": "Mend",
   "target": "self",
   "effect": "heal",
   "description": "Restore some of your lost health."
  },
  {
   "id": "magery.ward",
   "discipline": "magery",
   "name": "Ward",
   "target": "self",
   "effect": "ward",
   "description": "Raise a ward to absorb damage from the next blow."
  },
  {
   "id": "magery.sunlance",
   "discipline": "magery",
   "name": "Sunlance",
   "target": "enemy",
   "effect": "pierce",
   "description": "Send a shaft of light through the enemy’s defenses."
  },
  {
   "id": "magery.fireball",
   "discipline": "magery",
   "name": "Fireball",
   "target": "enemy",
   "effect": "burst",
   "description": "Hurl a ball of fire at one enemy."
  },
  {
   "id": "magery.force-wave",
   "discipline": "magery",
   "name": "Force Wave",
   "target": "enemy",
   "effect": "push",
   "description": "Push the enemy away and make room to move."
  },
  {
   "id": "magery.mana-siphon",
   "discipline": "magery",
   "name": "Mana Siphon",
   "target": "enemy",
   "effect": "siphon",
   "description": "Draw mana back when the spell strikes an enemy."
  },
  {
   "id": "magery.crystal-shard",
   "discipline": "magery",
   "name": "Crystal Shard",
   "target": "enemy",
   "effect": "expose",
   "description": "Leave the enemy exposed to your next hit."
  },
  {
   "id": "magery.rewrite",
   "discipline": "magery",
   "name": "Rewrite",
   "target": "enemy",
   "effect": "disrupt",
   "description": "Disrupt the enemy’s next attack."
  },
  {
   "id": "magery.unwrite",
   "discipline": "magery",
   "name": "Unwrite",
   "target": "enemy",
   "effect": "disrupt",
   "description": "Interrupt the enemy and hold off their next attack for longer."
  },
  {
   "id": "fencing.backstab",
   "discipline": "fencing",
   "name": "Backstab",
   "target": "enemy",
   "effect": "ambush",
   "description": "Attack from concealment."
  }
 ]
};

;
// Fourteen high-guard controls fitted to the painted leading foot.
const CutPaint=(()=>{
const frames=[{"root":[0,84.9,0],"mid":[-3.937,134.934,6.398],"belt":[-0.762,97.101,1.316],"nape":[-3.266,146.179,9.131],"head":[-3.266,157.172,10.995],"hips":-23,"chest":-32,"l":{"hip":[-9.481,84.9,-4.025],"knee":[-20.585,41.985,1.725],"ankle":[-15.72,8,-24],"toe":[-23.232,0,-9.873],"heel":[-13.255,0,-28.635],"shoulder":[-21.11,131.518,-3.777],"elbow":[-38.369,105.953,-5.598],"wrist":[-16.992,108.333,9.709],"fist":[-11,109,14]},"r":{"hip":[9.481,84.9,4.025],"knee":[14.278,50.169,31.753],"ankle":[15.72,8,24],"toe":[16.836,0,39.961],"heel":[15.354,0,18.763],"shoulder":[11.314,131.174,19.046],"elbow":[38.855,121.343,29.03],"wrist":[29.379,135.957,48.869],"fist":[25,139,54]},"ms":0,"grip":[25,139,54],"tip":[10.464,228.692,101.545],"guard":[23.753,146.697,58.08],"butt":[26.46,129.991,49.225],"edge":[0.335,-0.398,0.854]},{"ms":130,"hips":-10.612,"chest":-16.333,"root":[-0.142,85.3,-0.623],"belt":[-0.605,97.512,0.71],"mid":[-2.906,135.392,5.845],"nape":[-2.567,146.618,8.43],"head":[-2.474,157.608,10.306],"grip":[28.045,125.754,50.21],"l":{"hip":[-10.082,85.421,-2.474],"ankle":[-15.72,8,-24],"toe":[-23.232,0,-9.873],"heel":[-13.255,0,-28.635],"shoulder":[-21.538,131.572,1.215],"knee":[-20.478,42.133,1.548],"elbow":[-36.651,104.631,0.453],"wrist":[-26.217,104.22,24.701],"fist":[-23.281,104.128,31.493]},"r":{"hip":[9.797,85.179,1.229],"ankle":[15.72,8,24],"toe":[16.836,0,39.961],"heel":[15.354,0,18.763],"shoulder":[14.992,132.893,12.494],"knee":[14.328,50.567,29.15],"elbow":[36.606,112.149,20.065],"wrist":[31.294,122.589,43.724],"fist":[28.045,125.754,50.21]},"tip":[40.317,217.69,93.955],"guard":[29.098,133.643,53.964],"butt":[26.813,116.52,45.817],"edge":[0.248,-0.443,0.862]},{"ms":230,"hips":12.761,"chest":23.064,"root":[-1.816,84.66,1.431],"belt":[-1.717,96.904,2.552],"mid":[-1.991,134.947,7.004],"nape":[-2.616,146.151,9.459],"head":[-2.399,157.159,11.214],"grip":[30.299,150.258,35.29],"l":{"hip":[-11.846,84.874,3.717],"ankle":[-15.72,8,-24],"toe":[-23.232,0,-9.873],"heel":[-13.255,0,-28.635],"shoulder":[-18.322,130.243,17.816],"knee":[-20.778,41.084,2.837],"elbow":[-27.147,104.546,32.533],"wrist":[-21.688,112.918,56.968],"fist":[-20.161,115.257,63.82]},"r":{"hip":[8.214,84.446,-0.855],"ankle":[15.674,8.406,23.345],"toe":[16.831,1.713,39.894],"heel":[15.337,0.001,18.524],"shoulder":[15.912,136.861,-1.544],"knee":[13.456,50.962,28.29],"elbow":[28.186,119.452,20.841],"wrist":[31.836,142.978,32.251],"fist":[30.299,150.258,35.29]},"tip":[68.192,234.351,-9.53],"guard":[33.551,157.474,31.444],"butt":[26.493,141.811,39.792],"edge":[0.33,0.324,0.887]},{"ms":270,"root":[-1.827,83.75,4.102],"belt":[-1.604,96.004,5.102],"mid":[-1.198,134.106,9.007],"nape":[-2.048,145.309,11.518],"head":[-1.846,156.325,13.224],"hips":10.848,"chest":32.809,"tip":[60.502,222.239,-61.481],"grip":[28.195,167.924,19.269],"butt":[24.953,162.474,27.372],"guard":[30.974,172.596,12.323],"edge":[0.432,0.659,0.616],"l":{"shoulder":[-15.005,129.492,23.09],"elbow":[-21.58,104.954,40.682],"wrist":[-14.394,118.176,62.373],"fist":[-12.379,121.882,68.453],"hip":[-11.938,83.966,6.051],"knee":[-20.917,40.233,3.828],"ankle":[-15.72,8,-24],"toe":[-23.232,0,-9.873],"heel":[-13.255,0,-28.635]},"r":{"shoulder":[14.158,139.632,-3.201],"elbow":[24.28,134.481,25.537],"wrist":[29.496,159.825,20.3],"fist":[28.195,167.924,19.269],"hip":[8.285,83.535,2.153],"knee":[13.707,51.73,33.09],"ankle":[15.659,9.704,24.698],"toe":[16.828,3.439,41.412],"heel":[15.332,1.177,20.017]}},{"ms":320,"root":[-1.615,83.071,7.904],"belt":[-1.262,95.325,8.856],"mid":[-0.058,133.444,12.418],"nape":[-0.904,144.651,14.931],"head":[-0.755,155.666,16.648],"hips":3.597,"chest":34.34,"tip":[51.747,207.098,-83.118],"grip":[27.056,174.205,10.813],"butt":[24.578,170.905,20.239],"guard":[29.18,177.035,2.733],"edge":[0.474,0.785,0.399],"l":{"shoulder":[-13.503,129.193,26.966],"elbow":[-20.403,103.873,43.277],"wrist":[-13.513,116.723,65.286],"fist":[-11.581,120.324,71.455],"hip":[-11.892,83.287,8.562],"knee":[-20.784,39.67,4.493],"ankle":[-15.72,8.001,-24],"toe":[-23.232,0,-9.873],"heel":[-13.255,0.001,-28.635]},"r":{"shoulder":[14.863,140.612,-0.343],"elbow":[24.466,144.954,28.705],"wrist":[28.714,166.625,14.238],"fist":[27.056,174.205,10.813],"hip":[8.662,82.856,7.247],"knee":[14.106,53.752,40.734],"ankle":[15.649,12.311,29.749],"toe":[16.825,6.314,46.562],"heel":[15.328,3.71,25.157]}},{"ms":390,"root":[-2.118,82.224,13.797],"belt":[-1.537,94.424,15.215],"mid":[1.402,132.24,20.557],"nape":[1.128,143.451,23.181],"head":[1.126,154.427,25.137],"hips":-16.857,"chest":17.736,"tip":[72.204,226.213,-49.793],"grip":[37.601,175.877,32.568],"butt":[34.129,170.825,40.833],"guard":[40.577,180.206,25.484],"edge":[0.39,0.704,0.594],"l":{"shoulder":[-16.654,129.113,28.969],"elbow":[-27.134,100.451,33.817],"wrist":[-25.221,108.038,59.031],"fist":[-24.685,110.164,66.098],"hip":[-11.978,82.44,10.826],"knee":[-21.493,38.987,6.416],"ankle":[-15.931,8.849,-23.603],"toe":[-23.369,0,-9.614],"heel":[-13.27,1.14,-28.609]},"r":{"shoulder":[20.799,138.229,14.825],"elbow":[34.404,143.071,42.143],"wrist":[39.133,167.872,34.428],"fist":[37.601,175.877,32.568],"hip":[7.742,82.009,16.769],"knee":[13.553,51.621,49.031],"ankle":[15.657,10.206,38.043],"toe":[16.827,3.991,54.777],"heel":[15.331,1.665,33.379]}},{"ms":430,"root":[-0.749,81.196,16.126],"belt":[-0.364,93.348,17.962],"mid":[1.94,130.894,25.188],"nape":[2.089,142.094,28.01],"head":[2.019,153.046,30.099],"hips":-24.811,"chest":1.178,"tip":[87.918,248.108,22.202],"grip":[38.19,169.164,64.739],"butt":[33.199,161.242,69.007],"guard":[42.467,175.955,61.08],"edge":[0.162,0.387,0.908],"l":{"shoulder":[-18.097,128.503,26.506],"elbow":[-29.641,99.854,25.614],"wrist":[-32.158,106.255,51.102],"fist":[-32.864,108.05,58.246],"hip":[-10.104,81.411,11.821],"knee":[-21.754,38.383,8.512],"ankle":[-16.218,9.875,-23.064],"toe":[-23.538,0,-9.297],"heel":[-13.326,2.552,-28.502]},"r":{"shoulder":[21.887,132.678,27.73],"elbow":[35.499,136.465,55.211],"wrist":[39.748,161.394,62.791],"fist":[38.19,169.164,64.739],"hip":[8.605,80.981,20.431],"knee":[14.111,49.497,51.681],"ankle":[15.679,8.424,39.393],"toe":[16.832,1.599,55.888],"heel":[15.339,0.058,34.529]}},{"ms":460,"root":[1.805,80.042,17.48],"belt":[1.856,92.143,19.66],"mid":[2.736,129.415,28.45],"nape":[3.151,140.601,31.56],"head":[3.038,151.53,33.764],"hips":-29.109,"chest":-12.463,"tip":[82.694,248.547,98.701],"grip":[30.548,160.932,87.806],"butt":[25.315,152.139,86.713],"guard":[35.034,168.468,88.743],"edge":[-0.111,-0.057,0.992],"l":{"shoulder":[-16.963,127.628,23.619],"elbow":[-29.106,99.7,18.386],"wrist":[-35.166,105.279,43.468],"fist":[-36.864,106.843,50.498],"hip":[-7.202,80.257,12.487],"knee":[-21.797,38.041,10.803],"ankle":[-16.643,11.199,-22.263],"toe":[-23.76,0,-8.879],"heel":[-13.467,4.432,-28.237]},"r":{"shoulder":[20.731,127.962,37.074],"elbow":[29.494,134.402,65.996],"wrist":[32.658,154.394,82.945],"fist":[30.548,160.932,87.806],"hip":[10.812,79.828,22.472],"knee":[15.487,48.555,54.067],"ankle":[15.714,8.06,39.908],"toe":[16.836,0.244,55.96],"heel":[15.351,0,34.729]}},{"ms":490,"root":[4.93,79.361,18.126],"belt":[4.467,91.379,20.681],"mid":[3.063,128.21,31.108],"nape":[3.616,139.37,34.648],"head":[3.47,150.263,37.02],"hips":-32.283,"chest":-25.616,"tip":[56.386,213.563,171.9],"grip":[18.368,144.648,106.175],"butt":[14.552,137.733,99.579],"guard":[21.638,150.576,111.828],"edge":[-0.377,-0.522,0.765],"l":{"shoulder":[-14.074,127.132,20.484],"elbow":[-26.6,100.573,10.866],"wrist":[-35.72,105.348,35.176],"fist":[-38.277,106.687,41.99],"hip":[-3.788,79.575,12.645],"knee":[-20.679,38.206,11.46],"ankle":[-16.793,11.619,-21.983],"toe":[-23.832,0,-8.744],"heel":[-13.529,5.043,-28.121]},"r":{"shoulder":[17.908,124.914,44.374],"elbow":[20.741,129.992,74.722],"wrist":[21.651,141.005,98.698],"fist":[18.368,144.648,106.175],"hip":[13.648,79.146,23.606],"knee":[17.167,47.989,55.465],"ankle":[15.72,8,40],"toe":[16.836,0,55.961],"heel":[15.354,0,34.763]}},{"ms":540,"root":[9.785,79.806,19.219],"belt":[8.575,91.722,21.997],"mid":[3.682,128.003,33.265],"nape":[4.254,139.123,37.294],"head":[4.074,149.976,39.844],"hips":-33.712,"chest":-41.112,"tip":[-13.126,100.982,208.685],"grip":[-9.808,98.855,106.221],"butt":[-9.475,98.641,95.939],"guard":[-10.094,99.038,115.035],"edge":[-0.484,-0.875,0.003],"l":{"shoulder":[-9.151,127.618,17.716],"elbow":[-21.658,104.849,0.984],"wrist":[-33.87,108.263,24.139],"fist":[-37.293,109.22,30.63],"hip":[1.205,80.02,13.525],"knee":[-17.708,39.611,10.781],"ankle":[-16.856,11.791,-21.864],"toe":[-23.861,0,-8.688],"heel":[-13.557,5.296,-28.068]},"r":{"shoulder":[13.828,122.817,50.255],"elbow":[5.136,108.175,76.04],"wrist":[-3.447,101.017,99.958],"fist":[-9.808,98.855,106.221],"hip":[18.366,79.592,24.913],"knee":[19.765,47.57,56.07],"ankle":[15.72,8,40],"toe":[16.836,0,55.961],"heel":[15.354,0,34.763]}},{"ms":580,"root":[11.54,79.956,20.491],"belt":[10.027,91.843,23.247],"mid":[3.589,127.954,34.283],"nape":[4.146,139.06,38.478],"head":[3.953,149.901,41.076],"hips":-31.876,"chest":-48.098,"tip":[-42.34,43.306,181.991],"grip":[-19.531,78.115,88.275],"butt":[-17.243,81.608,78.871],"guard":[-21.493,75.12,96.336],"edge":[-0.412,-0.817,-0.404],"l":{"shoulder":[-7.283,127.704,17.302],"elbow":[-19.039,110.427,-5.46],"wrist":[-31.943,112.549,17.474],"fist":[-35.56,113.143,23.902],"hip":[2.781,80.17,15.076],"knee":[-16.11,39.987,9.925],"ankle":[-16.731,11.448,-22.099],"toe":[-23.802,0,-8.799],"heel":[-13.503,4.793,-28.17]},"r":{"shoulder":[11.481,121.96,52.317],"elbow":[0.521,96.922,66.731],"wrist":[-12.154,82.102,84.527],"fist":[-19.531,78.115,88.275],"hip":[20.299,79.742,25.906],"knee":[20.795,47.237,56.586],"ankle":[15.72,8,40],"toe":[16.836,0,55.961],"heel":[15.354,0,34.763]}},{"ms":640,"root":[10.543,80.545,19.517],"belt":[9.187,92.467,22.205],"mid":[3.3,128.765,32.928],"nape":[3.889,139.887,37.008],"head":[3.714,150.74,39.554],"hips":-28.106,"chest":-46.142,"tip":[-40.17,25.506,162.491],"grip":[-15.927,72.245,74.501],"butt":[-13.494,76.935,65.671],"guard":[-18.012,68.225,82.069],"edge":[-0.443,-0.735,-0.513],"l":{"shoulder":[-8.269,128.283,16.419],"elbow":[-20.178,112.58,-7.38],"wrist":[-33.106,112.836,15.637],"fist":[-36.73,112.908,22.088],"hip":[1.448,80.759,14.688],"knee":[-15.184,39.925,7.339],"ankle":[-16.18,9.746,-23.135],"toe":[-23.516,0,-9.337],"heel":[-13.316,2.373,-28.52]},"r":{"shoulder":[12.535,122.423,50.071],"elbow":[4.751,93.025,55.547],"wrist":[-8.394,76.426,71.315],"fist":[-15.927,72.245,74.501],"hip":[19.639,80.331,24.345],"knee":[20.391,47.888,55.085],"ankle":[15.72,8,40],"toe":[16.836,0,55.961],"heel":[15.354,0,34.763]}},{"ms":750,"hips":-18.517,"chest":-26.01,"root":[4.28,84.125,7.664],"belt":[3.791,96.236,9.723],"mid":[1.56,133.596,17.861],"nape":[2.125,144.791,21.039],"head":[2.095,155.724,23.23],"grip":[12.448,86.678,68.993],"l":{"hip":[-5.49,84.334,4.412],"ankle":[-15.72,8,-24],"toe":[-23.232,0,-9.873],"heel":[-13.255,0,-28.635],"shoulder":[-15.346,131.567,7.016],"knee":[-17.764,41.38,2.87],"elbow":[-28.112,109.873,-10.906],"wrist":[-39.574,106.945,12.696],"fist":[-42.778,106.138,19.318]},"r":{"hip":[14.05,83.915,10.916],"ankle":[15.752,11.024,36.72],"toe":[16.858,2.146,52.519],"heel":[15.356,3.326,31.052],"shoulder":[17.129,128.376,29.796],"knee":[17.063,53.377,43.419],"elbow":[20.253,98.48,36.955],"wrist":[16.963,89.714,61.639],"fist":[12.448,86.678,68.993]},"tip":[30.863,88.244,169.864],"guard":[14.028,86.813,77.649],"butt":[10.599,86.521,58.861],"edge":[-0.209,-0.977,0.053]},{"ms":830,"hips":-17.325,"chest":-23.602,"root":[1.104,85.198,0.877],"belt":[0.682,97.389,2.391],"mid":[-1.215,135.172,8.268],"nape":[-0.659,146.396,11.021],"head":[-0.653,157.374,12.967],"grip":[24.455,115.758,58.255],"l":{"hip":[-8.697,85.326,-2.17],"ankle":[-15.72,8,-24],"toe":[-23.232,0,-9.873],"heel":[-13.255,0,-28.635],"shoulder":[-19.277,132.247,-0.281],"knee":[-19.802,42.191,1.587],"elbow":[-32.845,108.561,-14.761],"wrist":[-30.617,103.01,10.952],"fist":[-29.791,101.87,18.217]},"r":{"hip":[10.906,85.07,3.924],"ankle":[15.719,9.478,26.344],"toe":[16.836,1.521,42.326],"heel":[15.353,1.465,21.12],"shoulder":[15.455,130.998,18.613],"knee":[15.118,51.78,33.456],"elbow":[33.72,107.24,26.145],"wrist":[28.071,114.846,50.787],"fist":[24.455,115.758,58.255]},"tip":[34.892,185.419,132.786],"guard":[25.35,121.736,64.651],"butt":[23.406,108.761,50.769],"edge":[0.25,-0.725,0.642]}];
const cells=[0,1,2,12,13,14,5,6,7,8,15,9,10,11];
const project=([x,y,z])=>[z,-.97437*y+.22495*x];
// Hand, neck base, rear sole centre, front sole centre, head tilt, near forearm mask.
// Native 627 px cells. The first sheet loads the strike, the second delivers, the third recovers.
const pins=[
[422,141,272,81,190,579,366,598,-3,[359,167,390,145,390,106,455,99,460,158,393,213,349,228]],
[417,186,273,81,192,579,368,598,-3,[342,197,400,171,419,145,450,155,450,230,326,254]],
[334,117,272,88,180,591,366,611,-4,[284,218,296,174,316,141,303,85,372,82,365,147,331,188,322,219]],
[268,54,273,105,177,591,375,610,-4,[222,18,309,20,362,137,326,176,272,105,282,90,240,68]],
[338,38,307,109,166,600,385,620,-3,[292,4,371,2,410,141,360,162,338,110,341,76,314,62]],
[464,71,333,110,164,600,388,620,-1,[371,165,394,121,441,79,439,37,501,33,507,103,408,184]],
[470,57,285,95,116,597,358,613,1,[382,111,423,79,446,28,510,25,509,86,378,175]],
[535,99,287,94,117,597,365,613,2,[432,109,526,66,575,73,570,138,437,170]],
[528,238,306,119,135,571,355,604,3,[437,187,576,192,570,299,401,245]],
[479,337,348,120,168,575,394,604,3,[381,279,417,254,521,321,508,382,462,378,393,312]],
[455,277,311,84,174,574,380,590,1,[337,253,374,220,502,255,493,320,409,301,350,280]],
[420,183,275,80,194,575,357,594,-2,[314,244,349,198,438,141,460,190,417,233,318,268]],
[319,83,267,105,193,596,362,610,-3,[301,147,286,51,353,52,351,196,320,187]],
[293,34,289,105,199,594,385,614,-2,[308,109,254,12,321,0,365,84,339,119]],
[319,38,283,110,167,591,387,613,-2,[309,117,281,11,352,5,370,123,340,113]],
[486,304,304,122,107,582,335,613,3,[388,290,422,251,523,287,519,344,446,333]]
];
const canvas=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a};
const fit=cells.map((cell,i)=>{
 const [x,y,nx,ny,rx,ry,fx,fy,tilt]=pins[cell];
 const f=frames[i],z=(fy-ny)/(project(f.r.toe)[1]-project(f.nape)[1]+1);
 const rear=-19,front=[30,30,30,30,34,43,45,45,45,45,45,45,39,31][i];
 const targetY=[4,4,4,4,1,3,4,4,4,4,4,4,2,4][i],rearY=-3.4;
 // Register the two boot contacts and neck of each complete painting to the same plane.
 const sx=(front-rear)/(fx-rx),rise=(targetY-rearY-(fy-ry)/z)/(fx-rx);
 const shoulder=project(f.head)[0],lean=(shoulder-rear-(nx+9-rx)*sx)/(ny-ry);
 const map=(u,v)=>[rear+(u-rx)*sx+(v-ry)*lean,rearY+(u-rx)*rise+(v-ry)/z];
 const [left,top]=map(0,0),head=map(nx+9,ny-8.5*z);
 return {left,top,z,grip:map(x,y),head,tilt,lean,rise,sx,front,cell}
});
return {fit,frames,canvas}
})();

const CutPlate=(()=>{
'use strict';
const names=['Plate Cuirass','Knight’s Plate','Sunburst','Gothic','Milanese'];
const keys=['plate','knight','sunburst','gothic','milanese'];
const ramps={
 'Original':[],
 'Iron':['353840','777d86','d1d6db'],
 'Steel':['293b4b','829eb0','dfeef7'],
 'Tempered Steel':['293649','5f8ba4','c5e6f7'],
 'Moonsteel':['3b304c','9284b4','eadfff'],
 'Starsteel':['1b3a35','66988b','b9f0d9'],
 'Silvered Steel':['433d56','a69fbd','f3f0ff'],
 'Gilded Steel':['503a1c','bc9047','ffdf90']
};
let images={},cache=new Map();
const shadeCache=new WeakMap();
function shade(im){
 let dark=shadeCache.get(im);if(dark)return dark;
 dark=CutPaint.canvas(im.width,im.height);const g=dark.getContext('2d');
 g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';
 g.fillStyle='rgba(30,24,30,.245)';g.fillRect(0,0,im.width,im.height);
 shadeCache.set(im,dark);return dark;
}
const off=([x,y],u,v)=>[x+u,y+v],angle=([x,y],[u,v])=>Math.atan2(v-y,u-x);
const mix=([x,y],[u,v],z)=>[x+(u-x)*z,y+(v-y)*z],dist=([x,y],[u,v])=>Math.hypot(x-u,y-v);
const down=(a,b)=>angle(a,b)-Math.PI/2;
const plates={
 plate:{k:[81,269],a:[68,332],heel:[68,358],e:[72,172],c:[74,121],w:[92,219],h:[243,109],palm:[144,101]},
 sunburst:{k:[79,266],a:[71,332],heel:[71,358],e:[71,172],c:[71,118],w:[85,218],h:[242,109],palm:[146,102]},
 gothic:{k:[78,267],a:[68,331],heel:[68,358],e:[72,172],c:[72,118],w:[88,218],h:[246,108],palm:[155,101]},
 milanese:{k:[80,268],a:[71,331],heel:[71,358],e:[73,167],c:[75,120],w:[91,218],h:[241,107],palm:[143,101]}
};
const faceplate=[
 [52,98,68,95,81,99,92,102,100,101,105,100,113,108,116,119,110,151,116,173,103,180,69,181,55,170,59,151,50,133,45,113],
 [53,91,72,89,90,99,103,93,108,107,115,121,110,152,114,169,97,178,65,176,53,165,56,150,50,139,47,116],
 [45,98,58,95,76,97,89,99,106,99,112,108,114,124,110,145,109,162,96,175,88,182,56,172,58,148,53,139,38,114],
 [59,89,70,94,85,98,93,96,105,90,115,117,111,145,114,159,104,172,69,174,55,166,56,152,47,135,39,112]
];
const guardBack=[49,117,52,108,58,102,67,98,81,97,101,101,109,110,112,124,106,145,103,168,94,178,66,177,56,167,57,153,55,145,51,132];
const backplate=[48,111,50,105,58,100,71,97,96,101,105,104,110,121,102,148,100,167,94,178,66,177,53,167,54,149,44,128,44,105];
const hems=[
 [56,157,65,161,92,166,106,161,114,154,127,194,124,215,113,223,109,211,88,215,82,214,81,232,53,230,49,214,42,205,50,178],
 [56,152,76,161,98,162,110,154,120,184,126,202,118,220,111,211,101,228,86,223,80,233,48,217,42,200,49,167],
 [55,153,76,164,94,171,108,155,121,184,126,208,112,197,100,232,83,213,61,236,55,209,49,213,42,197,48,166],
 [58,154,76,160,93,159,108,150,124,196,113,203,99,208,81,213,63,211,44,199,48,177]
];
const rearHems=[
 [54,155,71,164,96,166,105,162,111,184,117,228,80,232,79,216,60,213,54,216,43,210,44,189],
 [54,155,87,164,103,160,122,209,108,222,75,232,69,219,59,228,48,211,42,218,43,188],
 [53,158,85,163,103,154,118,192,116,214,111,209,106,221,84,229,74,200,65,235,51,210,42,217,41,190],
 [58,148,81,158,102,155,114,189,118,204,99,215,79,214,63,207,50,206,43,198]
];
const shell=[
 [49,119,53,109,59,104,71,99,84,101,92,107,98,120,95,130,89,137,71,140,56,136,50,129],
 [42,129,43,111,55,98,66,95,84,101,98,111,101,127,88,121,72,118,55,122],
 [48,133,51,111,65,90,93,109,103,126,86,118,74,118,60,124],
 [53,131,55,116,61,106,72,103,87,105,95,115,97,131,88,125,78,123,63,124]
];
const elbow=[
 [54,171,58,163,69,160,81,164,91,172,78,183,67,187,59,182],
 [53,177,62,155,89,170,69,190],
 [55,175,62,151,89,173,68,193],
 [58,161,70,162,80,167,87,161,90,167,68,179,58,175]
];
// The painted guard shows the sword-side back and leading right leg.
// Keep the forward drive and strike poses common to both versions.
function sole(i,look){
 if(look.armor==='Tunic')return [CutPaint.fit[i].front,4];
 if(look.original)return [38,4];
 return [[30,4],[30,4],[30,4],[30,4],[34,1],[38,4]][i]||(i===12?[35,2]:i===13?[30,4]:[38,4])
}
return {ramps,sole,kit:{shade,plates,faceplate,guardBack,hems,rearHems,shell,elbow,off,angle,mix,dist,down}}
})();

const Kite=(()=>{
'use strict';
const {sin,cos,abs,sqrt,min,max,round,floor,ceil,hypot,PI}=Math,rad=PI/180;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const l=hypot(...a);if(!Number.isFinite(l)||l<1e-9)throw Error('Degenerate orientation');return mul(a,1/l)};
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const normal=(axis,preferred)=>unit(add(preferred,axis,-dot(axis,preferred)));
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const maps={},meshes={},cache=new Map();
// Height, widest chord, grip height from top, attachment offset, crown,
// rim thickness, boss relief, lower forearm strap distance.
const types={
 'shield-kite':[87,42,.315,7,3.6,2.86,0,22.3],
 'shield-wooden':[60,60,.468,7,1.8,3.25,6.4,0],
 'shield-iron':[44,44,.482,6.6,2.3,1.95,4.8,0],
 'shield-tower':[112,65,.342,8.5,8.3,3,0,30.2]
};
async function texture(key,side){
 const img=await bitmap('art/shields/'+key.replace('shield-','')+'-'+side+'.webp');
 const w=img.width,h=img.height,g=readTexture(w,h);g.drawImage(img,0,0);
 const rgba=g.getImageData(0,0,w,h).data;
 // Identify the opaque rim on each row. The painted front and back are
 // registered to the same physical cross section, even for the oblique reference.
 const bounds=[];
 for(let y=0;y<h;y++){
  let left=0,right=w-1;const isSolid=x=>rgba[(y*w+x)*4+3]>145;
  while(left<w&&!isSolid(left))left++;
  while(right>left&&!isSolid(right))right--;
  if(left>=w)bounds.push(bounds.at(-1)||[w/2-1,w/2+1]);
  else bounds.push([left,right])
 }
 return {w,h,rgba,bounds}
}
let loaded;
function init(){
 if(!loaded)loaded=Promise.all(Object.keys(types).map(async key=>{
   const [front,back]=await Promise.all(['SW','N'].map(t=>texture(key,t)));
   maps[key]={front,back};meshes[key]=geometry(key);
 }));
 return loaded
}
function profile(key,v){
 const [h,w,,offset,crown,t,boss]=types[key];
 if(boss)return w*.5*sqrt(max(.0002,1-(2*v-1)**2));
 const {bounds,w:width,h:height}=maps[key].back;
 const [l,r]=bounds[round(v*(height-1))];
 return .5*w*max(.01,(r-l+1)/width)
}
function surface(key,x,v,back){
 const [h,w,,offset,crown,t,boss]=types[key];
 const s=(2*x/w)**2,y=(2*v-1)**2;
 const relief=boss?boss*sqrt(max(0,1-(s+y)/.052)):0;
 return (back?-1:1)*t*.5-crown*(s+(boss?y:0))+(back?0:relief)
}
function geometry(key){
 const [h,w,handle,offset,crown,t,boss]=types[key];
 const cols=boss?24:14,rows=boss?28:32,points=[],faces=[],front=[],back=[];
 for(let s=0;s<2;s++){
  const shell=s?back:front;
  for(let j=0;j<=rows;j++){
   const v=boss?(1-cos(PI*j/rows))*.5:j/rows;
   const row=shell[j]=[],extent=profile(key,v);
   for(let i=0;i<=cols;i++){
    const u=i/cols,x=extent*(2*u-1),z=surface(key,x,v,s);
    row.push(points.length);points.push([x,(v-handle)*h,z,s?1-u:u,v]);
   }
   if(!j)continue;
   for(let i=0;i<cols;i++){
    const a=shell[j-1][i],b=shell[j-1][i+1],c=row[i+1],d=row[i];
    faces.push([a,b,c,s],[a,c,d,s])
   }
  }
 }
 function rim(a,b,c,d){faces.push([a,b,c,2],[a,c,d,2])}
 for(let i=0;i<=cols;i+=cols)for(let j=0;j<rows;j++)rim(front[j][i],front[j+1][i],back[j+1][i],back[j][i]);
 for(let j=0;j<=rows;j+=rows)for(let i=0;i<cols;i++)rim(front[j][i],front[j][i+1],back[j][i+1],back[j][i]);
 // Two strips form the projecting handgrip and (on larger boards)
 // the brace. Their outer faces remain visible on an edge-on turn.
 function band(y,length,drop,width,brace){
  const drawSegment=(u,v,w,q,mat)=>faces.push([u,v,w,mat],[u,w,q,mat]);
  let old;
  for(let j=0;j<=14;j++){
   const a=(j/14-.5)*PI,x=length*sin(a),depth=surface(key,x,handle+y/h,true);
   const z=depth+(-drop-depth)*(brace?cos(a):min(1,cos(a)*1.7));
   const first=points.length;
   for(const [dy,dz] of [[-width/2,-.6],[width/2,-.6],[width/2,.6],[-width/2,.6]]){
    points.push([x,y+dy,z+dz,j/14,(dy+width/2)/width])
   }
   if(j)for(let k=0;k<4;k++){
    const m=(k+1)%4;
    drawSegment(old+k,old+m,first+m,first+k,k===0?(brace?5:3):4);
   }
   old=first
  }
 }
 band(0,boss?9:10,offset,4.8,false);
 if(types[key][7])band(types[key][7],key==='shield-tower'?14:10,offset+5.7,5.6,true);
 return {points,faces}
}
function basis(yaw,tilt,roll){
 const a=yaw*rad,b=tilt*rad,r=roll*rad,N=[sin(a)*cos(b),sin(b),cos(a)*cos(b)];
 const side=[-cos(a),0,sin(a)],drop=cross(N,side);
 const V=add(mul(drop,cos(r)),side,sin(r)),U=cross(V,N);
 return {N,U,V}
}
function project(key,center,b,point,props={}){
 const {N,U,V}=b,hand=add(center,N,-types[key][3]);
 return {key,...props,N,U,V,hand,center,base:point(center),grip:point(hand),n:point(N),u:point(U),v:point(V)}
}
function fit(f,i,action,point,d,key='shield-kite',ratio=1){
 const block=action==='block',tower=key==='shield-tower',round=types[key][6]>0;
 const load=[0,.25,.6,.9,1,.85,.53,.16,0,0,0,0,0,0][i];
 const brace=f.brace??(block?[0,.12,.35,.64,.86,1,1,.83,.74,.76,.62,.39,.22,.075][i]:0);
 const power=({descent:1,short:.64,sweep:1.12,thrust:.52,backhand:1.17,lunge:.58,stab:.81,wand:.44,throw:.72})[action]||0;
 const open=[0,.03,0,0,0,.1,.32,.6,.88,1,1,.91,.38,.09][i]*power;
 const counter=action==='backhand'?[0,.32,.72,1,1,1,.92,.8,.47,.16,0,0,0,0][i]:0;
 const reach=action==='wand'&&tower?load:0;
 const spacing=f.brace?(.45*load+.33)*brace+(round?load*.41:0):0;
 const flourish=f.ability==='beat-and-thrust'||f.ability==='drawn-point'||f.ability==='rewrite'||f.ability==='unwrite';
 const vacant=(f.ability==='cross-cut'||f.ability==='rending-cut')?open:0;
 const extra=spacing*37+(flourish?load*16+open*11:0)+(round?vacant*22:0);
 const yaw=-24-6*counter-8*reach+load*10-22*open+brace*17-(tower?5:0),tilt=-17+5*load-7*open+brace*10+(tower?5:0);
 const roll=24-3*load+9*open-brace*11-(tower?8:0);
 const frame=basis(yaw,tilt,roll),{V,N}=frame;
 const shoulder=f.l.shoulder;
 const sweep=action==='sweep'||action==='backhand';
 const out=(tower?6:0)+((sweep?10:5)+(tower?6:0)+(round?22:0))*open+35*counter+10*reach+extra;
 const arm=unit([-12-out+3*load+brace*9,-28+2*load-6*open+12*brace,17+4*load-(sweep?10:14)*open+14*brace-20*counter-11*spacing-6*vacant]);
 const elbow=add(shoulder,arm,31*ratio);
 // Short bucklers have a single centre grip. The other two follow the brace.
 const fore=round?unit(add(add(mul(V,-1),N,.52),[1,0,0],.17)):mul(V,-1);
 const palm=add(elbow,fore,30.5*ratio),center=add(palm,N,types[key][3]);
 return project(key,center,frame,point,{i,d,action,elbow,yaw,tilt,roll,stow:false})
}
function backFrame(f,ratio){
 const yaw=f.chest*rad,V=unit(add(f.belt,f.mid,-1));
 const N=normal(V,[-sin(yaw),0,-cos(yaw)]),U=cross(V,N);
 const mount=add(add(f.mid,V,14*ratio),N,19*ratio);
 return {N,U,V,mount}
}
function stow(f,key,point,ratio=1){
 const [h,,handle]=types[key],b=backFrame(f,ratio);
 const center=add(add(b.mount,b.V,(handle-.5)*h),b.N,key==='shield-tower'?5.25:0);
 return project(key,center,b,point,{stow:true})
}
function local(key,face,point){
 return project(key,[0,0,0],basis(face,0,0),point,{stow:false})
}
// CPU orthographic rasterizer. Each physical orientation is independent of its
// attachment point, body and outfit, so the preview can reuse the rendered tile.
function bounds({key,u:U,v:V,n:N,base}){
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 for(const [x,y,z] of meshes[key].points){
  const a=x*U[0]+y*V[0]+z*N[0]+base[0],b=x*U[1]+y*V[1]+z*N[1]+base[1];
  left=min(a,left);right=max(a,right);top=min(b,top);bottom=max(b,bottom)
 }
 return [left,top,right,bottom]
}
function bake(t,scale){
 const {key,u:U,v:V,n:N}=t,{points,faces}=meshes[key],mapsForItem=maps[key];
 const belt=[95,53,32],trim=[125,84,48];
 const rim=key==='shield-iron'?[126,106,83]:key==='shield-wooden'?[106,81,61]:[152,112,65];
 const verts=points.map(([x,y,z,u,v])=>[scale*(x*U[0]+y*V[0]+z*N[0]),scale*(x*U[1]+y*V[1]+z*N[1]),x*U[2]+y*V[2]+z*N[2],u,v]);
 let l=Infinity,h=Infinity,r=-Infinity,b=-Infinity;
 for(const p of verts){l=min(l,p[0]);r=max(r,p[0]);h=min(h,p[1]);b=max(b,p[1])}
 const ox=floor(l)-2,oy=floor(h)-2,w=ceil(r)-ox+2,height=ceil(b)-oy+2;
 for(const p of verts){p[0]-=ox;p[1]-=oy}
 const pix=new ImageData(w,height),data=pix.data,depth=new Float32Array(w*height).fill(-Infinity);
 for(const [ia,ib,ic,side] of faces){
  const A=verts[ia],B=verts[ib],C=verts[ic];
  const x=A[0],y=A[1],dx=B[0]-x,dy=B[1]-y,ex=C[0]-x,ey=C[1]-y;
  const det=dx*ey-dy*ex;
  if(abs(det)<.0001||(side===0&&det<0)||(side===1&&det>0))continue;
  const x0=floor(min(x,B[0],C[0])),x1=ceil(max(x,B[0],C[0])),y0=floor(min(y,B[1],C[1])),y1=ceil(max(y,B[1],C[1]));
  const za=(B[2]-A[2])*scale,zb=(C[2]-A[2])*scale;
  const nx=dy*zb-za*ey,ny=za*ex-dx*zb,sign=det>0?1:-1;
  const lighting=sign*(-.41*nx-.73*ny+.55*det)/hypot(nx,ny,det);
  const light=side>=2?.77+.55*lighting:.87+.18*lighting;
  const map=side===0?mapsForItem.front:mapsForItem.back;
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
   const p=(i+.5-x),q=(j+.5-y),s=(p*ey-q*ex)/det,t=(q*dx-p*dy)/det;
   if(s<-.000001||t<-.000001||s+t>1.000001)continue;
   const k=j*w+i,z=A[2]+s*(B[2]-A[2])+t*(C[2]-A[2]);
   if(z<depth[k])continue;
   depth[k]=z;
   const v=A[4]+s*(B[4]-A[4])+t*(C[4]-A[4]),u=A[3]+s*(B[3]-A[3])+t*(C[3]-A[3]);
   const row=round(v*(map.h-1)),span=map.bounds[row];
   // Compensate for foreshortening in the oblique painted face.
   const adj=side===0?(key==='shield-wooden'?.076:key==='shield-tower'?.108:0):0;
   const tx=u+adj*(1-abs(2*u-1));
   const ii=(row*map.w+round(span[0]+(span[1]-span[0])*tx))*4;
   const edge=side>=2||map.rgba[ii+3]<100;
   const stud=side===5&&abs(u-.5)<.068&&abs(v-.5)<.44;
   const tint=stud&&(abs(u-.5)>.043||abs(v-.5)>.27||abs(v-.5)<.055)?[208,155,81]:side===3||side===5?belt:side===4?trim:rim;
   const patina=edge?.88+.10*sin(v*321+u*175)*sin(u*211-v*882)+.08*cos(v*44)+(side>=3&&v<.11?.28:0):1;
   for(let ch=0;ch<3;ch++)data[4*k+ch]=(edge?tint[ch]:map.rgba[ii+ch])*light*patina;
   data[4*k+3]=255
  }
 }
 for(let k=w;k<depth.length-w;k++){
  if(depth[k]===-Infinity)continue;
  if(depth[k-1]!==-Infinity&&depth[k+1]!==-Infinity&&depth[k+w]!==-Infinity&&depth[k-w]!==-Infinity)continue;
  for(let ch=0;ch<3;ch++)data[4*k+ch]*=.5
 }
 return {im:pix,x:ox/scale,y:oy/scale,w:w/scale,h:height/scale,depth,bytes:w*height*8}
}
let memory=0;
function surfaceTile(t,detail=false){
 const scale=detail?4:2.25;
 const id=t.key+'/'+scale+'/'+[...t.u,...t.v].map(v=>round(v*10000)).join(',');
 let tile=cache.get(id);
 if(!tile){
  tile=bake(t,scale);
  while(cache.size&&memory+tile.bytes>5*1024*1024){
   const k=cache.keys().next().value;
   memory-=cache.get(k).bytes;cache.delete(k)
  }
  memory+=tile.bytes;
 }else cache.delete(id);
 cache.set(id,tile);return tile
}
function relief(t,detail=false){
 const a=surfaceTile(t,detail);
 return {x:t.base[0],y:t.base[1],z:t.base[2],angle:0,left:a.x,top:a.y,w:a.w,h:a.h,width:a.im.width,height:a.im.height,depth:a.depth}
}
function draw(g,t,detail=false){
 const tile=surfaceTile(t,detail);
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 patchImage(g,tile.im,t.base[0]+tile.x,t.base[1]+tile.y,tile.w,tile.h);g.restore()
}
function strap(g,t){
 const distance=types[t.key][7];
 if(t.n[2]>-.13||t.stow||!distance)return;
 const loc=add(add(t.grip,t.v,min(26,distance)),t.n,-5.4);
 g.save();g.transform(-t.u[0],-t.u[1],t.v[0],t.v[1],loc[0],loc[1]);
 const grad=g.createLinearGradient(-7,0,7,0);grad.addColorStop(0,'#321b15');grad.addColorStop(.54,'#885130');grad.addColorStop(1,'#2a1814');
 g.fillStyle=grad;g.fillRect(-7,-2.7,14,5.4);
 g.strokeStyle='#cfaa68';g.lineWidth=.83;g.strokeRect(-2.3,-2.6,4.6,5.2);g.restore()
}
return {init,types,fit,stow,backFrame,local,basis,project,profile,surface,bounds,relief,draw,strap,unit,add,mul,cross,dot,normal,stats:()=>({memory,entries:cache.size})}
})();

;
// Keys align by action phase, so a paused comparison keeps its pose.
const Moves=(()=>{
const {add,mul,dot,unit,cross}=Kite,rad=Math.PI/180;
const names=['Descending cut','Short cut','Sweeping slash','Thrust'];
const clocks=[
 [[0,130,230,270,320,390,430,460,490,540,580,640,750,830,960],[0,105,210,285,356,409,437,458,479,503,559,658,810,922,1060]],
 [[0,60,99,136,170,198,219,239,258,279,311,368,429,488,560],[0,62,110,156,198,224,245,263,281,301,345,413,491,562,635]],
 [[0,85,145,217,273,330,368,402,435,467,522,598,688,775,870],[0,98,166,239,317,371,405,431,455,480,553,648,763,872,988]],
 [[0,58,113,158,200,235,261,286,313,346,408,460,541,602,681],[0,67,114,178,235,264,289,313,335,357,436,514,601,682,765]]
];
const pick=(a,p)=>clocks[a][+p];
// Shoulder to fist azimuth, elevation, reach. Blade azimuth, elevation.
const path=[null,[
 [18,9,43,-17,61],[21,3,39,-6,60],[33,0,35,12,65],[49,3,32,36,70],[61,10,32,65,68],
 [55,11,37,69,58],[41,9,43,60,48],[26,6,50,44,37],[14,1,55,32,21],[5,-5,58,16,4],
 [-15,-11,55,-13,-4],[-22,-14,48,-23,-9],[-3,-10,44,-6,17],[14,1,43,-9,44]
],[
 [18,9,43,-17,61],[26,1,41,4,54],[44,-7,41,34,42],[65,-10,45,72,28],[83,-8,49,116,14],
 [78,-5,53,119,9],[65,-2,56,98,7],[46,1,60,66,4],[26,1,62,36,2],[8,0,63,10,-4],
 [-20,-4,61,-26,-2],[-46,-8,53,-62,-7],[-16,-11,47,-33,9],[9,-2,42,-13,42]
],[
 [18,9,43,-17,61],[24,1,38,-16,49],[37,-15,35,-14,33],[42,-24,31,-11,18],[44,-30,30,-9,9],
 [48,-29,30,-11,7],[31,-21,37,-9,6],[19,-12,46,5,0],[14,-6,56,10,-2],[10,-3,63,12,-4],
 [10,-3,63,12,-4],[13,-9,50,7,-1],[22,-16,37,-9,15],[23,-3,38,-12,41]
]];
const facing=(yaw,pitch)=>[Math.sin(yaw*rad)*Math.cos(pitch*rad),Math.sin(pitch*rad),Math.cos(yaw*rad)*Math.cos(pitch*rad)];
function version(i,id,power,feet){
 const base=CutPaint.frames[0],row=path[id][i],drive=[0,0,0,0,.03,.17,.34,.61,.87,1,.97,.8,.33,.04][i];
 const sweep=id===2,stab=id===3;
 const coil=[0,.21,.55,.83,1,.87,.66,.39,.15,0,0,0,0,0][i];
 const end=[0,0,0,0,0,0,0,0,0,.15,.6,1,.45,0][i];
 const plant=[0,0,0,.02,.16,.52,.89,1,1,1,1,.91,.45,.07][i];
 const weight=power?1:.77;
 const step=(stab?25:sweep?15:9)*plant*weight;
 const sink=(stab?13:sweep?9:6)*drive*weight+coil*(power?5:2);
 const shift=(stab?27:sweep?19:14)*drive*weight-coil*(power?6:3);
 const hips=-23+coil*weight*(sweep?48:stab?24:34)-weight*(12*drive+7*end);
 const chest=-32+coil*weight*(sweep?76:stab?54:64)-weight*((stab?15:11)*drive+(sweep?19:6)*end);
 const root=[drive*7,85-sink,shift],mid=add(root,[-4,49,6+drive*weight*(stab?15:8)-coil*3]);
 const belt=add(root,[0,12,1+drive*3]);
 const head=add(mid,[1,23,5+drive*3]);
 const f={...base,hips,chest,mid,belt,root,head};
 feet[0][2]=30+step;feet[0][1]=[0,0,0,.5,2,4,2,0,0,0,0,.75,2,.5][i]*weight;
 for(let side of ['l','r']){
 const n=side==='r'?1:-1;
 const hip=add(root,facing(90+hips,0),10*n);
 const knee=n===1?[14+drive*4,50-sink*.35,31+step+drive*8]:[-21+drive*4,42-sink*.48,1.7+drive*12-coil*4];
 const shoulder=add(add(mid,facing(90+chest,0),19*n),[0,-3-(n===1?drive*2:0),0]);
 f[side]={...base[side],hip,knee,shoulder}
 }
 const A=f.r.shoulder;
 const [az,el,r,y,p]=row;
 const axis=facing(az*(power?1:.85),el),reach=r-(power?0:drive*3);
 const hand=add(A,axis,reach);
 // Two-bone arm with the elbow biased outside the ribs.
 const along=(reach*reach+31*31-33*33)/(2*reach);
 const pole=[.72,-1,-.42];
 const outward=unit(add(pole,axis,-dot(pole,axis)));
 const elbow=add(add(A,axis,along),outward,Math.sqrt(Math.max(0,31*31-along*along)));
 const blade=facing(y*(power?1:.92),p);
 const cutting=sweep?[-Math.cos(y*rad),-.86,Math.sin(y*rad)]:stab?[0,-1,0]:[-.52,-1,0];
 f.grip=hand;f.tip=add(hand,blade,102.56);
 f.edge=unit(cross(cross(blade,cutting),blade));
 const leftElbow=add(f.l.shoulder,[-11,-27,9]);
 const leftHand=add(leftElbow,[8,5,28]);
 return [f,hand,head,A,elbow,leftHand,leftElbow]
}
return {names,pick,version}
})();


;
// Brasswake attack folio. Artist's dimensions in cm, independently of either
// body and of the camera. See Equipment.md for controls and source paintings.
const Armory=(()=>{
'use strict';
const {sin,cos,PI,hypot}=Math,TAU=2*PI;
const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
const sub=(a,b)=>add(a,b,-1);
const mul=(u,s)=>[u[0]*s,u[1]*s,u[2]*s];
function scalar(x){if(!Number.isFinite(x))throw Error('Invalid equipment measure');return x}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function unit(v){
 const m=hypot(...v);
 if(!Number.isFinite(m)||m<1e-7)throw Error('Degenerate equipment axis');
 return mul(v,1/m);
}
function vector(v){
 if(!v||v.length!==3||!v.every(Number.isFinite))throw Error('Invalid equipment vector');
 return v;
}
// Butt to palm. Optional second value is the signed second palm position.
const seats={
 w0:[9],w1:[11],arming:[10],w15:[10],falchion:[10],w3:[11],w5:[11],rapier:[11],w14:[9],
 w2:[27,-19],w4:[32,-24],w6:[30,-22],w7:[48,46],halberd:[48,46],w8:[48,46],
 w9:[44,36],w10:[44,36],w11:[44,36],w12:[44,36],w13:[8],w16:[8],
 w25:[60.5],w26:[88],w27:[14,38],rod:[39,-30],'farm-hoe':[34,38],'taming-crook':[48],
 'off-book':[3,30],'off-orb':[0]
};
const keys=Object.freeze(Object.keys(seats));
const isShield=k=>typeof k==='string'&&k.startsWith('shield-');
const empty=k=>!k||k==='none'||isShield(k);
const itemFor=(look,t)=>t?.key||t?.item||(t?.passive&&['off-book','off-orb'].includes(look?.off)?look.off:look?.item);
function metrics(k){
 if(empty(k))return {front:0,back:0,support:null};
 if(!Object.hasOwn(seats,k))throw Error('Missing Armory model '+k);
 const [back,support=null]=seats[k],length=FolioData.items[k].cm;
 if(!(length>back))throw Error('Missing length for '+k);
 return {front:length-back,back,support};
}
// In each local model, A runs from pommel to tip, B points toward the
// cutting edge, C is the blade normal. Positive projected depth is nearer.
function basis(o,a,b){
 const O=vector(o),A=unit(vector(a)),C=unit(cross(A,vector(b))),B=cross(C,A);
 const world=([i,j=0,k=0])=>add(add(add(O,A,i),B,j),C,k);
 return {O,A,B,C,world};
}
const restHeight=6.8,bookSeat=7.18;
const bow=k=>k==='w25'||k==='w26';
// Solve against the centerlines used in the mesh. Bowstring length is fixed.
// A nock at P and tips at ±span define an ellipse with major radius F.
// Choose tip sweep so the limb keeps its braced arc length as well.
const bends=new Map();
function bend(key,solve){
 if(!bends.has(key)){
  if(bends.size>=128)bends.delete(bends.keys().next().value);
  bends.set(key,solve());
 }
 return bends.get(key);
}
function solveLength(lo,hi,residual){
 for(let j=0;j<24;j++){
  const mid=(lo+hi)/2;
  if(residual(mid)>0)hi=mid;else lo=mid;
 }
 return (lo+hi)/2;
}
function arc(span,offset,count=30){
 let length=0,prev=offset(0);
 for(let i=1;i<=count;i++){
  const y=offset(i/count);
  length+=hypot(span/count,y-prev);prev=y;
 }
 return length;
}
const limb=(t,short,load,side)=>side*t*t+(short?(3.8-1.58*load)*sin(PI*t*1.43)*sin(t*PI):1.32*sin(PI*t));
const prod=(t,x)=>52-(52-x)*t**1.66;
const caneOffset=(t,flex)=>flex*t*t*(.54+.46*t);
function bowBend(k,F,brace,q,nock){
 const v=sub(nock,q.O),back=-dot(v,q.B),n=dot(v,q.A),offset=dot(v,q.C);
 if(Math.abs(n)>=F||Math.abs(back)>95)throw Error('Invalid equipment draw');
 const key=[k,F,back,n,offset].map(v=>typeof v==='number'?v.toFixed(7):v).join('|');
 return bend(key,()=>{
  const short=k==='w25',load=clamp((back-brace)/(66-brace),0,1);
  const size=arc(F,t=>limb(t,short,0,-brace));
  const spanAt=d=>F*Math.sqrt(Math.max(0,1-((back-d)**2+offset**2)/(F*F-n*n)));
  const sweep=solveLength(0,Math.max(brace+1,back),d=>arc(spanAt(d),t=>limb(t,short,load,-d))-size);
  return {load,side:-sweep,span:spanAt(sweep)};
 });
}
function prodBend(released){
 if(released)return {prodX:40,prodZ:34};
 return bend('prod',()=>{
  const size=arc(34,t=>prod(t,40),18);
  const lateral=x=>Math.sqrt(34*34-(x-15)**2);
  const prodX=solveLength(17,39,x=>size-arc(lateral(x),t=>prod(t,x),18));
  return {prodX,prodZ:lateral(prodX)};
 });
}
function rodBend(F,flex){
 if(Math.abs(flex)>=F)throw Error('Invalid equipment deflection');
 if(!flex)return {forward:F,flex};
 return bend('rod|'+F+'|'+flex,()=>{
  const forward=solveLength(0,F,d=>arc(d,t=>caneOffset(t,flex))-F);
  return {forward,flex};
 });
}
function drawState(k,t,m,q){
 const released=!!t.flight||!!t.gone;
 if(bow(k)){
  const brace=k==='w25'?14:18,rest=q.world([restHeight,-brace,0]);
  const nock=!released&&t.draw?vector(t.draw):rest;
  return {...bowBend(k,m.front,brace,q,nock),nock};
 }
 if(k==='w27')return {...prodBend(released),nock:q.world([released?40:15,5])};
 if(k==='rod')return rodBend(m.front,scalar(t.flex??0));
 if(k==='off-book'||k==='off-orb'){
  const passive=!!(t.passive||t.stowed),stowed=!!t.stowed;
  return {passive,stowed,open:passive||k==='off-orb'?0:clamp(scalar(t.open??1),0,1)};
 }
 return {};
}
function registration(k,t){
 const m=metrics(k),q=basis(t.origin,t.axis,t.edge);
 let {front,back,support}=m;
 if(k==='w16'&&t.flight){front=back=12}
 const state=drawState(k,t,m,q);
 const tip=q.world(k==='farm-hoe'?[110,12]:[state.span??state.forward??front,state.side??state.flex??0]);
 const butt=q.world([state.span?-state.span:-back,state.side??0]);
 const r={key:k,grip:q.O,support:support==null||state.passive?null:q.world([support]),tip,butt,
  axis:q.A,edge:q.B,normal:q.C,projectile:null,flight:t.flight??null,gone:!!t.gone};
 if(bow(k)||k==='w27'){
  const isBow=bow(k),nock=state.nock;
  r.string=isBow?[butt,nock,tip]:[q.world([state.prodX,5,-state.prodZ]),nock,q.world([state.prodX,5,state.prodZ])];
  r.nock=nock;
  const tail=t.flight?vector(t.flight):nock;
  if(!t.gone){
   r.travel=t.flight&&t.flightAxis?unit(vector(t.flightAxis)):isBow?q.B:q.A;
   r.projectile={tail,tip:add(tail,r.travel,isBow?74:49)};
  }
 }
 if(k==='w16'&&t.flight&&!t.gone){r.projectile={tail:butt,tip};r.travel=t.flightAxis?unit(vector(t.flightAxis)):[0,0,1]}
 if(k==='off-orb')r.center=q.world([10,0,state.stowed?2:0]);
 if(k==='off-book'&&state.passive){
  r.center=q.world([0,0,state.stowed?0:bookSeat]);
  r.tip=add(r.center,q.A,11);r.butt=add(r.center,q.A,-11);
 }
 // Guides follow the handle axis. A contact can be offset from that axis,
 // e.g. a hammer face or the curved point of a cutlass.
 r.contact=r.tip;
 if(k==='w15'||k==='falchion')r.contact=q.world([front,k==='w15'?-8.4:-4.7]);
 if(k==='w3'||k==='w4'||k==='halberd'){
  const heavy=k!=='w3',pole=k==='halberd';
  const h=pole?15.55:heavy?16.9:11.8,w=pole?16.4:heavy?17.11:15.1;
  const center=pole?front-28:front-h;
  r.cuttingEdge=q.world([center+h*(.114+(heavy?-1.13:-.82)*.5+.42),w*(heavy?1.046:.997)]);
  if(!pole)r.contact=r.cuttingEdge;
 }
 if(k==='w5')r.contact=q.world([front-10,7.4*cos(.14),7.4*sin(.14)]);
 if(k==='w6')r.contact=q.world([front-6,11.8]);
 if(k==='taming-crook')r.contact=q.world([front-15.45,16.11]);
 if(k==='off-orb'||k==='off-book')r.contact=r.center??q.world([15,0,state.open?0:-8.8]);
 if(r.projectile)r.contact=r.projectile.tip;
 if(r.gone)r.contact=null;
 return {m,q,state,r};
}
function inspect(look,t){
 const k=itemFor(look,t);
 if(!t||empty(k))return null;
 const {r}=registration(k,t);
 if(k==='halberd'&&look?.action==='polecut')r.contact=r.cuttingEdge;
 return r;
}
function tip(k,t){return !t||empty(k)?null:registration(k,t).r.tip}

// Privately sampled surface relief from the illustrated steel, staff and axe
// handle. These are luminance deviations, never alpha masks or silhouettes.
// Sampling once keeps file://, the standalone edition and PNG export identical.
const orbLight=Uint8Array.from(atob("hYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWppKWnq4WFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFvLy+wry0s7CvraqjpaGgoqGehYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFwcTAw7+9u7q2sbCrpqOjmpiWlJWWmZugnqCFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhcXLxb+6tLKpoZyXkY+Rk5iamJeanJeWlpKOj5SbnJ6hhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFyODg0sG0qp6UioeEg4GAgYWNlJWdnJmal5CNiYaHiouPlpyehYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYXP4OvVwbWhk46IhIuIh4GDgoeDg4SChYuKiomGhZKhoKCYjIaLlJqahYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhcbR39m6s5+Vko2Lh4qIgHp6e4mGgICAgYaHgH16e4CFlqGmsLSqn5eQlZOUhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhc7Q08e0qJGTmZCRjIuLjY+OjYuQiYmKiIeGl4p6d3h+h4+UlpyosauvnoyLjpaZhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFysrDwLSuoJWYk5WeraehnJmUj4uKh4WGi4iJhoaMiHt8fHyAhIuNlZ2fo52Thn6CkZWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYXFzci6taefo5uYnp+1zdvRsKmknJOPjIqLi4uLhoSIiYqJg39+fn2Gh4WKjpKXlZCMe3qDj5OFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYXM0ce1qqCTkJacprnO4+3t7s64taafnZqZlpKTkY+Jh4uOjImFh4qDhoeFhIWDgoWIjY57eH2Jk4WFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYXN1cixnpGKjJKhsc/u9Pj5+vDrs62ztraxopiWlZSXlpSTk5CJkJCMhYSGhoaDfH53e3t+h396foeWhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYXF1dKynJSFjJKkveP4+/r5+fje0Lq7ubOooZiVmJmbl5iemJqXkY2UjYWGh4iDg4B7e3p5d3h5e3h8i5+FhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYXAzcutmI6HjpGhwOb7/fz8+fPh6PPdtq2inJiYmpyalpWYnZ6fnZWRmJKKiImHh4SEf4F/fn14dHJwdn6Nn4WFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYXCysamlo2RkpWdu+P6/f38+/ny9fbq4rypoJ6cnZ2fnpuYnJ6foJ2cm5aWkIuLiomIiIWBg4J9fn10cm91fo6bhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYXE0MmllY2Ul5STnrTQ7/v67/T6+vbo1sGunZmYmaCeoqKfn6CgoJ+ioqSknJSPi4qKi4yNiYSCfXx9enZyb3mCipaFhYWFhYWFhYWFhYWFhYWFhYWFhYXC1M+pk5CZnZaXnK65xdbu4+z3+/Tn0r2qoJmXmZqbnqGgoKKgoqKjp6enqqOdlYyKiYqKjI6IhX9/fn9+fnd0e3qLlYWFhYWFhYWFhYWFhYWFhYWFhYWFzs2vkJGYm5ycnri4sbfBy9/3+vbhy7eon5ydnZ6dnJyhoKChoKKjpaqpqKahoJmPiomJi4iKi4uGgIGHhoWJfnl5fI2UhYWFhYWFhYWFhYWFhYWFhYWFxc3Fl5OqraSqrLfEuK+2usTQ5+rbxbainpibn5+am5+dm52joqOkqKappqenpaOclY+MjY6IiYmIi3+Ii42Gkp5+fXZ+jpCFhYWFhYWFhYWFhYWFhYWFus7FmZm0s6KnqbXAx8XDwsHN1dPVybalnJuYmZmXl5ebnJ2foqKkpqeopqSmpaWnn52XkJGRi4iHh4uHhIuOj42jn391dYSPhYWFhYWFhYWFhYWFhYWFtsbKqJK1s66nqrXIz9DIysbLy9HMy8Kqopyfl5ubnKChnZ2goaCgoaSmqaelpaWko56al5SUlJOPjImNjIyMj4+PnKuQhnx8hpGFhYWFhYWFhYWFhYWFhbzGtZagu7Wlq7TH1Nnh18TJxsC+ybepoJ+ZmpmZmZqZnqCcnqCioaKnpqqnpqWkoqGemZaTkpOQjoyLjY2PkI2Pj5SlqJSEf4KLhYWFhYWFhYWFhYWFhcDFuaCbs7mtsLjCz9fj69Dj49DEvbmlnpqbmZqZlpmZm5ydnZ+eoqWmp6mopaSkpKGioZyXkZCRj46LiouOjo+NkJGXpLOskIGCio+FhYWFhYWFhYWFhYXFu6WYo6+wr7rGzdXb8OXi+vft2r6pn5ugpaKZmpecnJubmp2fnp+hpammpaWioaGio5+dmpSRjo+Ni4qKjIuKjI2PlKiwr5WFf4yOmoWFhYWFhYWFhYXAzKOUnbO2rLjE09Xt7+3f+/z7+uu+paSlr6+hnJubnJqampudn6Cgn6KnpaWkoqKgoaObl5SYk5OMjIyLjIyLi4uLjY+apKSTj4CFl5aFhYWFhYWFhYWzwcGfka6+tq+40NLm9PHc+/39/fjQvaynqaitnpmbmp2ampeYn56foaGkpKWkpaKjpaGgnJeSlZGLiouLjI+NiIqIiYyPl5iWkpSLf4qfnIWFhYWFhYWFu8Wvip+yubS3u9LR4vDk6vv8/vvmyLGxyK6poZqZnJydnZ6en52hoaCioaWioqGio6OinZiSko6Pi4eJiouLkYmLjI2OjpeYj46UloSBmJOFhYWFhYWFhbu5k4isu7m1trm9y9fj2/X7/Pzxz7Sx0tbFrZ6bmZ2fn5+foKGhoKGioqWjoqGfn5+fn5mVkY6NjIqJioyKjI+NioqLjo2Wk4mMj5SLfYeTloWFhYWFhbW8oYOatby2s7e4u8fFwtHv9/r22rmvuuHTx6uenJmeoaCgnqChoKCipKKkoqGhnp2enZyXk46NjImJh4mKiImJi4uLjo+Nk4+FiI2Ri4GBjJSFhYWFhYW6sZCFsry1srK0t8XJv7K70dzb4bqpqsPQxrWhmpqcn6KhoJ+foaKio6SjoqSgnp2dnZuXlJGNh4aGhoaHh4aHh4iIiI2LjI6Mgn2Cj4+TgIaShYWFhYWFu6iLl8y7ubezs7XCxbisu8fIvbqmobTJzcConpqZn6Kio6Kin6Gio6OkoaWhoJ2ampuXlJGLiISDhYmJh4eFi4iJiYmMjIeHiYJ8e4mPmoyGjpaFhYWFtLSefJ7Ex723tLe5vLmnr7m7v7ihnKCyvcWzoZ6dm6KkpKWmoqKjoqSjoaCgn5+cmpaTkYyIioWDhoWHjZCOioyNjpCQkJGIfoSBfHuBjpebgIuThYWFhbGnk36yy8vCura0trqznay3t7iomZuepaevoJ6bm5uipqanqaupp6WkoZ6hoaGbnJmVko+IiIuJh4eIiIeLiomLi42PkJORjH2Cg3p6f4mSn4eHlIWFhYWvoYyEwtLFvrm5uri2p5yts7Czm5manqGdnZqam5udqaenqKqrqqqnpKOgo6SfnZuXk5OMi4mJiYiIiouJi4yLjo6PkJOVlo6EfoN+e4CFkZmOhJSahYWwrJyJlMnWyL65urq2rp2dp6mnppWWmJqbmpmampucoKukpqirrKuqqaikoqKfn5mXk5GQjIqMi4mLjIyNjIyNjI6PkpKTlJaQhn9/gHx8go+WlYGUnYWFsKiUgqDM2ci/u728tKmZm56hopyUlZWVmJqbnJyanqWqpqmoq6qpqKqqpaGhnZqXlZKSkIuLjYqKjI6Pjo6OjY6Ojo6SkJOVkYeCfoB8fIOIlJaAkJqFhbCii3+pw83Iwru8uLKil5qdn6GUlJWVlZiZnJ+fmpukoaCmpqmqp6Wmp6agoJyWkpKSlJKMiouJio6QkI+RkJGSkJGOkY+SmZmIiIKDf3yGhpGYg5KahYWxm4eDvsTFxL65saiql5OWm52ikI+RlZeWmpqdnJibn6Cgo6OlqKWop6WkoKCfl4+QlJeUi42MjZCRkZGQkJCRkpOTkZOTlpqcjouFhYR9i5CRn4yWnYWFrJGDiMPIxL+zq6alo4iLlZueno6Nj5GTlZaZmZiYmpyenqCkpKShpqakop6cmpSPj5KSkoyQkJGRkZGTkY+SkpSWmJWcmZuenpSLh4SDhYuMkJudn52bhamLf4/DrrWxqKqlopaChZWZmpaLi42OkZSWnJaTlpibnpmhoKGin6GhoZ6cmpaRkJGQk5GOkZSUkpCTk5GSkpWXm5yYmpucnp6VjJGIhYWVj46Zo6WbmoWjhX2Op4+Nlqqzo52RiYyWkZOSiIuLkJCRk5aTkpOXnZucoqChnZ6dm5qXlpWSkJCTk5OSlJiYlpWUlZWVlZaYm56dnJuanqChmYyNjo2Nm5WNmamslpyjooF5hYyIgoupqZGViIaOmY+QjYeJi46OkJGTlZaVl5+ZmZybmpiVmZOTkpGQkZGSlJWTkZOXlpSUmJmamZmbnZ+ioJ+dm56ippaQkJWXlpWXkZuvsJWgpaJ+coGAgn6SvK2Fh3p7hpWOioaEh4uKi4yPjZGQlJaalpaXmJaTlJSRj46PkJOQlJeYmJSTmJaUlJmcnZudnqKjpKSkoqWpq6yZlp2joJucmpGgtKiaoaacenSIfZJ5kK6fgoF2eIOPiYWDg4mLiYqLi4qLi42RmZWXl5ORjJSTkJCQjJKOkZSWm5iVl5iYl5ibm5qbnJ6jpKeoqqmrr7CsqqKqpKignpuco7KhnKGhmXhvfnh2f3p6enp3gXJ7ioaDf4OJioiHioqLi4uNkJiTlJCUkZKTkIyMjYuMjpGUm5mWlpmamp2fnZ+doqCho6asq7CtrbC4sKqoq6GkpKCfqLTDn5ykn5F4anV2bHl2dHJzcXl3doSGgoSEiYeHhIiHjYyKjZOVkI2Qko+QkY2Ojo6Ojo+SmpuamJeYmpqam56go5+jpaaqsLKxsayutrSsrK6kq6ykpK23uJybqJyVemlvcGdxdHRvcG9wb3mEgX6Cg4ODhYODiIuJiYqUlI6LjpGQkJGQkI+Rj4+SlpmZmZmWmpqenZ+jpaenqKusrrK2srCtrLW4s6+ppKSvrK23ua2cmqiFmXtqZ2pkb3l3cG5vbG54gIF/gIKBgoSEhYmNioiIjY2Lio2OkJKSkZGQkJGPlZeYmJeZmZ6boJ+ip6qrrbGvrKytqqyqrKy1vb64qqqsuri4wrOsnp2qhZp/bGVqZWuGgnRpa2Zzd3uAgH9+gH+BhIeHjIyJjYyKi46QkZOTlJKTkpKTk5WZnJmamZuioaSjpKywrKuvr6qqraqpqamqssHMvLa0uMfCvrWmrKOlrIWbhnRqbG5shn10aWtqbnJ5goN8foB/f4CGioqNj5CMi42PlZWVlZaTkpKSlJaZmqGanZuhpaqmpa2ysaqqrrKsqaytqqmprLjFysK8uLzMz7qqmqmlqqiFm4l6dG5ubXRycWxsaW5xc3qCf3qCgoKBgYWNjpGPjo+SlZeVlJaXkpOTk5SamJ6fnp+hpK6vra+xrrOwsrW0sbO2sa2ssLfHz9XLwLi/0NKwoZeopq2FhZuOf3Rwc254enBvbmxvcHF3fX9+hIWCg4OEho2RkI+Nj5aYlpKRkJWTk5OVlZeXnZ2gpaqxrrO0sq+vrrW3ubi5ubOvtMDDyc/Ty8O/x9DCqpqara6vhYWXlYRyb3t0d3tzbm5vaW1xd4B5fIGGg4SDgoCJhYqOi46WlZOSk5KSkpOWmJaWlqOgo6qzs7Ozs7Kxs7K5ury9u7m4sLW6v8jV2cnIxsvIuqukoK+2sYWFhZyOeG99fHx8dGtqa2tub3V8d3V6gIOBenqChoOCiIuSl5eSkJSUk5aXmJiYmJ2jpamxta2ys7Ozs7O2uby/wsC6ure+vsjU3d7My8jIwK2yqKi3wbOFhYWfloRwf4GBfXZrcmptbm51fXtzdn1/fXV6gIOCgYaJkpyVlJOXlpiamJmZl5yjqa2vtLOwsLO0tLW3u73Bw8bBvLy+wMTS3OXbzcnEw7SmuqqwxMGvhYWFnZ6TfH6ChX19cXFybXRwd4GAd3t6ent1eX+Af3+BiYuWopeXmpmZmJibnJyhpquss7azsLi2uLi8vr/Cw8nJwr/CwMXO2uDp29G/u7WuqLuuusy8hYWFhZ+il4p9gIJ8f3ZwdXN2dXZ8fXd4dHh9fHl5fHyAhYuCjY+XlZOXmpqbm6Gkpam2rbCxsrG3ury/wMHExMfPzszExcvL1uDl7NzItrSsqrG2ucLPt4WFhYWFoqCSjY6AfYB9e3l4eHVxbnZ4d3J1dnd6fIKBhYeKgomMkZWcmZqanKClqKuysq+ztLa3uLzBx8jHx83H0dPMxMbQ093l6+rLtLC1rai9wcPTyrKFhYWFhaSkmoyTk4eFhX59fnpzbWxvfXh2dnp5eX6AhYiLi35/h4yQl5+joaKnq6+vsaqurrS0tru8wcbGyczNzNHPzcjMz9ni5OPhvKuxsq2vvMrQ2cCFhYWFhYWlqJqVjJiUkY+FfYyCeXBvbX16d3h9enp9f4KLi4eBgYSKiZCVn6Opr7Gyqqqrr7C0tLW5v8XIzMvNz9HRz8/R19vf29fXzLawra2wuLzT2dC4hYWFhYWFhaShnImQjIyLg32Li4N4d4GIfnl7fHp8e4CDjo6IhIaGiouQlZiep6ipqKaoq6yyurq7u8TKzM7Pz9LV19XU2d3c3NXQ08O2sq+tub7H19PDt4WFhYWFhYWorqaNlIyFgYKGj5iShIKJjYOEf315fnt/goyOjIiHiYuNkZial6ClpaSmpq6utL2/v73Hzc3Qzs7U2Nvb2d7b3dza2djEwru3ucvK1szVvYWFhYWFhYWFha6xnI6PiX99fJ2gmZGPkY2Dg4OAfX13hnyMlYyHiYmNkZOVlJuioquppqetsbe+w8jKyMvP0dTV2Nvg3Nvd29rh4d7PxsPGwsfO1tjC1cSFhYWFhYWFhYWssKyZkZGFe3SDkJOWmJWNhIeLgXyCe3+Di5COiouKi4+VlZqfpqiutbO1t7W8w8zKzdDT19ne4eLc2tzf497a4Nzaz8bVzMLL1eXX08eFhYWFhYWFhYWFha2ypp2PiIB0eIWGj5ikp5COlIh/gX5/gYeRkoqLjYuQlZagpamrsbS4t7e8wcTJz9La3eHl5+rn49/d3+Lj4t7f183JztXU1OLqzMzPhYWFhYWFhYWFhYWoqa2jlo2HfXV4f4OLlZ+YkZOThoWEgoSIkZKOioyNk5adoqmrr7O1ub7BxMbHztTW2uDi5ubk4trW3OPq5ujp4dnPztLl5+Hq3MPBhYWFhYWFhYWFhYWFhaexr6Wej4eAeXx8foKMjZCXnJWPjoeNioyNjoyMjZKZoKOprbG1uLzCxMvN0tPW2eDh4eTk3dzY2ODr8uzw8eri4tvg8ufm6M7CwoWFhYWFhYWFhYWFhYWjrrSrqKiWjoF8eXl5foSGjZahlpOOk4+Njo+RjJGXnqKjqa60uL2/v8LM0dTV19jc3Nnd4d/g4+Po8vX4+vrz6/Do7evp5t/IwoWFhYWFhYWFhYWFhYWFhauvtaukp5OLg3p7dnF9iIOIjZGKlpeWl5KOlZOXnaOlpauwtbzAvsDKzNHX1NfZ0tHP1t3g5vLx8/n7/P388vL09vXt6unSxYWFhYWFhYWFhYWFhYWFhYWFrba6ppyrl4mCfXuAfXyDhoeRmZSYmJmflpWbmp2lo6mrsLS7vMDEycfGzNLQzc/NzNHc3+jx+fr8/Pz7+PP5+Prr8e3WzsmFhYWFhYWFhYWFhYWFhYWFhYWrtrGgmZqOi4aEf3t9goWJkJOenJiVlJWTlJmeo6OjqKuvsrS4ub28wMLDyM3M0dTW3+jw8vb4+/v7+vr8/Pnv5+jg3NKFhYWFhYWFhYWFhYWFhYWFhYWFpq22qJqMhImLioiAgoeJjIyQlZqfnJqXkZWZmpygo6Cnqq2vtbm5u77BxcnP0NfZ3OTs8PX5/Pz7+/v7+vbw7ujv4uWFhYWFhYWFhYWFhYWFhYWFhYWFhYWkra6YlYB/g4mMjYiPjYyMjY+Tmp2hnpWYmZmZoqCgpaaorrC5ur7Axs3R1Nrc3+Pr8vX2+f39/Pz9+PHo3uby5eiFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhaSrn5GHfnx+gYqPkJePi42RkpSdoqyioaGfnZ+en6CipqutvL7CwcnP1dPl5ujr6vX7+vz+/f399uzl29fi6N+FhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFn6mZh3x+fnp9gIucnJiTkpKYnZ+krKyrpKGho56gn6Soqre4vcDJ0Nnc6+7p4uT2+/z9/f318N7a19Tb6+DchYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWkrJeDfYB4dXuBhY2qppuXmp6goqOprqWkpKGenqGlp6uwtL7Bx9DS1dzf3uDs+fv8/v7778na09Hc7efchYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhaGilYt/e3RweYaPlKampKampaamqLi5p6KhoKKjpqutsrq+v8HGztne4eTu9/n59PXw3srJ0MjR3OXhhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFoKCVinp8b2x4goiSmpyhpaWrrq2ytLKqqqqqra2vsba+wMHGycnQ0dvp+Pz78+Lp4NPKzs7T2+TkhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFn5OCfnhzdX6Fh42Ul5qbn6uutbeysba6tra2srC8v8PIy8rPytfl8ff6+fTv5d/V1drZ3N6FhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWflIx/d3l7iY+KjZCUl5GVoaamo6KkqauywsK+0cnN0tHP2M/Z3OTr7+Tv6ODZ1uXl5d+FhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhZqckot/fIKOkYmLjZORkJaVm5aUl5mdo6uusMDIztLPy8vKy8nO1Nbm8Ofe3ezz6N2FhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhZeWlYqHjI2clZOTk5CNi4uMiYiKjI2OlZ+hoZ+jrba4wLnB0tTr+fjq7vHv5IWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFlpiVmpKGk6qloaKnm5GIhoeLj5CUmJqcoqmtsKalqa+6ztLU6/Xx6d/ehYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYySk46OnqequLSnm5WWnZ+emJiboqejl5SZoaezxMzY6u/r3NKFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYiIjJGZn6GwubatpqOhpKSmqKCcmp2mrbfByNTe49/h3IWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYyOkpOVm6Cjpaisn6aoqKamq7O0v8LCv8PLz8/QhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYaIio2Pi4qUmp6eoKusrausrbG2hYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFh4OHj5eYmJqbmaCFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhQ=="),c=>c.charCodeAt(0));
const patinas=["hHFwdHRze3pZk35ncHV8ep5+dm1tc25uR5dseHVucG6bf2xsbGmAhVygem9paG91hoNzfH18fHpHo4F2b3R4eZiVc3+CfX6ER49/eH6CfnZijG55dH2BhEeViW52fnyAeqd1fG9qdYJHpo9zeHpwfqqtiIyBe3J1fHyTgnx9en2jhnF4eICHfmqgoIKEhH15mH16f3yEg4Jrom1tdXd+h6CMgoJ/fX1wR6SBgoKAgH2cgneDfX94f0+jeoR7e3pzfpB3g4OGg3tHoYyEhICAfoekdX18joWER36OcXiAiXxplXZ7fIeDf0eWoHV+hYp/paV3cHNzfIFpaZNydHZ/epZnZ3ZxbGtxV6qqd3VrcHWZgHp6f4J1cmKNcXF8gHdpl4V/e3t6h35LooR6enR6iaKFd3l1dHZ/S5h7en92eHaHhXh6cnRzdlGfdnZ4fH95kpp5gH1+hoBHpYKAfYJ9fnugen10eouKTZ59b3Rtfo2rq3h7eHiAgH6qmnJ8eneIjGpqeHeIjIp5o4R0cnWFjat/h397fXaBXKSPiop4eX+mfnhxfHl8hGuoeYSAgHt4n4CGfnZ7iZhLpYJ9b3BwiKV/iIR4dn+LWqiCin51fX2RiXuCiYiKi0emgIOEgISPmph7io2Bg4FHmol+gXt/hKOHh4GAf4J+cZWVeoODgX6ad319i4F6fXijfn5/hI6EqH1+i4uKhYiJn4WOjpCHhKB5dn54eH2HfJNzfIaGiIOug3l6ho6OhIqsen2Df3+LqIiPjYCBhYVmnX6KiZGEhKeAgICBfn+Jf6eGi32CdoSPj39/g4mGfqWgeoB6iYyIiHZ2eHZ9foOjjnZ7fX98hJKNhYV6gYeBhnh0k5WJhoKHc3t/f4OBgZh7e397hIKIom51c4KChYJ9i3Z4fHmIh513dW+De3t+eqFrc3eAgX+qend1f4Z6dV+deHZziYJ7n3x8enaBf3x3pnt5d3iEeoBxeniCeH6Ho5d4f3t9fIJ+dHZ8gnx9cqRvb3V7g3t+kXR2c3RtfommgHZ2eXBrgHlyfH99d4qOqHB5e3t7c4iMfYSHgnx9f6V3gH+NjYWBi3dvcniGhoece317eXx8go18f4eGgICAo4p1fI9/e3udeYSDiYKDf4KNe4SBhYB+c3OCh4qCh4GRkXiDg4eBgoGDg4GAfHJ1pG9vf4GCgoB7d29vb3eEcqOBd3dzf36Bhn+Cg4OPiIikeXV5eXNxiXFwgYyGhoiJqoWAfo6OhYSJd3iDiYGEdpVvb3uPiIWLh3uAgXd7fnugh3yBhHx5eJd2eHZ+joaCpIZ8e397hYd5eYSEd3aBiJaEe3R7f4ODfoSEf4WQhIaNdYGBgoB9fg==","f3Jwg42LdoOguZ+LoJR/fIJraX97a4eNiqithJuPfG1/bGh8hXqQipqnn42AgX11empndX5/i4CQoZSbiXRtendza3aLX32lkJ2cnKCLbYR1eGx3iXZ0hJiHoJOJhWpufXZugXdidHGEm6GUiIpwantvbn9xbYSFhIqZpYtvaW6AaG9/bWqLinqXo4l7fWlrb2hsglxumY98mqiaf250aHNqbYFidpCUdY6qkn5+cXFpZXN9goCOboSnnpeAeGuEc2dpdHuDi31+n6eTf4JseXhocW57gYiBjaesnYJ3c4NzfXF5fHiJkY2HmYJyeXKEcH95aWZ/j459g5iMgIFweXJ/e3lzhX5ziJiYjoKFfnZvdG57f5B/bIGbmox5ioJwcn1oaG9zioyTk6iQi4J/cl6BeXh/fXdveZCRiHyLhGxnkIR3iYeQgHiGnYeNf21zY4F/eIWKdoCrppSLgox0ZGeJf3GInH9shqqfgXeEcnhzi4BxgXl8c5KkjpCMjXZzbIR+cYCAcn2XiYeQl3l4i2yAg3d/dXh2oKV3pp1scXhzdnZ6fnZ2lqOtia2beniCeW1qe3trcnaao4mNlIx9a25jd4BvY314m5qKlpiQeG14bHp9Z1VrjY+Fh4yFjnxzeHF8eHdjfoWhlY6amJB/anx0fX91aHCHeJeRh4iId2aCe396fHZ4ipCImJabjXJhgnh8eHt7eYpqjZqUko1qYWZ4e39uYmyZh3ORlZWEc2lsf3V3dnFphol5loyJjX1sfoR7c3txe6SIe5yWi4R4dGSNgHZ5cH+oin6NhXmDc3KHfnN9fnN8gX2FhK6dfXV+h3V9fIF9c4p/lpyBdXtscol6f3uAgHuNg5eShnx1anBjgnB7d398eYyAiYaBdWNxZ5CFgoJ5dYCLjH6Hh3ZffWV4eYJ5gnNqhIOUi35+ZH+NdH+De316fYWfo5t/gWmDjXN1hH18fnuPmp+YeWxhb5KEbHB8eXZ/d5CXjHZ1YHmRinhuiIl2fH+jpJZ+a15shoRxb4mcdYt/lJOPfn1vdl+Ae3tvf3WEkHmInZF6cHlmf4J6eXJui5B7iaWOcnV4an5/iXZ7c32IfYSbi4B7dmB9kpKBbniUdnyal4OCb2d7j4uAgG56eX+ck5R+dGluh5OJiYB7eYKNnpiMdn1tcHyEg3Z5cn1ze5abjoCFemp7eIeGiHt6eXqYl4l5f3l1e3B4f46JenBskJyOiXZkeXBvg4KOgXZ0b6atkIl0aX13doeEjId1cWl9mZJ8c2d2fHWCho6EeYJ1fZOUh35sfHdqf3iHeXh8gIGIg3Rtb3V5ZnV+fYF4gI1/gouBiX12gGN7lnZjfIqKb4KLf4FncQ==","eXiGfn9kZoOhrqx8h36CfXJ4gXt8fIBuYnaaipZ+fHx2en5+g4KGg394aHeCnIh/dXZ3doOCjJCmo5BmY2eGe3Bzf3+JfpONfGlykYdxY3pyeHSAiJF3Z26Rh46OhH9tdXh3gWpmbod+kYqKgoSIf4N1a2Z4knODfoOIhoCBhnxpZHh2cneBuXF6hJR/hXp4cHB3dHB8doCHuXaFiYV+e3Zyf3V3eHqIipOSuYF1eXRydHJ4fHiCiJaNgoeLlIxub3RzeXiAgIubjH6ZhoqKh3l3cXZ5fIaLkZCLi6OCgoVueXx4fYmIiZmdk4qXjIOGYW53gZCCjpaWi4uOlpKCf29lbWWEmqybj5GUmJOGeHt6gH6IZ2t8mJackJGGf3yAfnp3g319YWaBq7mWn4B8gHF3eX5+jnyHamVtnYOJeHd2dXx7g4uSkoWNb2Z3ioh1hYeBiH93kYaijaWWe2eDfH13e318goKPqpyEZWdza2J0doV6fH6PsXxpZXt/gYB5eHx9eI6KeWlzc4SBjHx2dnJzeIR1ZnN5grm5dYR3e3lydm1gbnuCcnp8jZ6ndXlzb15pc315goSLenx/iYiJcWlvdHZ4fYCFh42AkYuNdXtzcW93d4F/h4ONd4CEgn1/a3V2f319f4uIhXt4j4aCdnBjanqBgn+biY2NjYuCgXt0c414Zm6QqpWXmo6GgHt9f356fn1oZXKrsqyPlYKHenZ5fH+JeYFvZX2mqIWFhYFwc3d+joaGiYVzYnCNlISBcXh2e4WEho+ZoZFvY3SHgnZ9e4aAgouLmaSgi2xmYW1udXN6foGDkZl7amd9gHhqcnJzeZOLoXFiZnqKgXV1d3JvdYKJdGuHpH95f319f3dyfXppbH1+f4SQuH56eHpzdmVldnmFgH5/eYqCuIp1cWNwcXZ9gXt9hX6ChICJkYNucnV8eIODgnt6fpODkHuFcnZ1dHiKj4eMjoyjfoZ8emN2eoZ4kneEi5KTjnx9h4FwZ2RygZGdnZeDj5WNgIKAfHuQcWBqhqOQjpSGioSKe3h4enJ6b2N0g7mloYWNh3h5dX95g36GemN0f6+Vi4R8dnN/dYSKfnx9amRyfIiLenZ2fX5/h4KLi5inmWtmdX12dHqLgoaAn6uYb2R4fGhmcHd3d3+BoJtqan2AiYB5dHRyenZ8hmVtZnt9f5J8fXd2fHx2Y3R4gIa5bHyGfXt2eXlkb3R5c3h6f4GyhXBzb2FrcXp8hH6CgH+AgoOPhXNueXRzeHWAfomGkI2GlYl/dXd3dXd5fIaEnYePmXt/f3N7enp+eISEi4mMj4eCeYxmYnp8gYiDj5KMk5CUhXd9bXd8Ym2GnqmhjZaBkIl/eQ=="].map(s=>Int8Array.from(atob(s),c=>c.charCodeAt(0)-128));

// Metal, wood, cord, stone and trim are separate surfaces. Fixed pigments
// and gems retain their own colors through every material selection.
const steel=[152,151,146,1,0],bright=[213,213,202,1.08,0],flank=[119,115,111,.94,0],
 iron=[83,84,86,.78,0],edgeDark=[52,54,56,.52,0],brass=[185,133,65,.9],
 gold=[235,187,105,1],bronze=[107,68,33,.54],shadow=[49,31,26,.1],
 wood=[129,75,41,.16,1],walnut=[95,54,34,.23,1],cane=[193,125,56,.34,1],
 blackwood=[67,46,38,.19,1],heartwood=[131,53,36,.26,1],
 hide=[94,51,32,.15,2],oxblood=[126,40,32,.22,2],navy=[45,63,73,.26,2],
 teal=[41,82,76,.21,2],wine=[91,42,60,.23,2],cord=[161,117,66,.14,2],
 bone=[220,199,164,.31],linen=[221,204,176,.09],paper=[239,219,179,.12],
 jade=[47,144,95,1.15],ruby=[162,40,42,1.04],blue=[54,105,159,1.1],
 amethyst=[152,102,173,1.18],quartz=[209,181,224,1.06],amber=[255,137,42,1.03],
 glass=[145,170,192,1.2,3],ink=[111,66,47,.12],spark=[248,236,176,.72,4];
const finishes={
 Original:null,Iron:[[.70,.71,.73],[.82,.77,.71]],Steel:[[1.03,1.075,1.11],[.98,1.01,1.05]],
 Silvered:[[1.16,1.22,1.28],[.87,.92,1.08]],Gilded:[[1.34,1.02,.61],[1.12,.93,.75]],
 Ash:[[1.07,1.06,.97],[1.34,1.63,1.73]],Yew:[[.92,.96,.96],[1.13,.83,.72]],
 Carved:[[1.06,1.02,.92],[.88,.87,.91]],Runed:[[.72,.91,.99],[.55,.76,.94]]
};
const glassTint={Iron:[-26,-22,-19],Steel:[-4,4,12],Silvered:[14,20,23],Gilded:[32,11,-19],Ash:[11,9,-4],Yew:[7,-14,-24],Carved:[-2,-14,-6],Runed:[-45,14,30]};
const materials=Object.freeze(Object.keys(finishes));
function palette(finish){
 const colors=new Map(),shift=Object.hasOwn(finishes,finish)?finishes[finish]:null;
 return m=>{
  if(colors.has(m))return colors.get(m);
  let pigment=m;
  if(shift&&m[4]!==undefined&&m[4]<3){
   const f=shift[m[4]===0?0:1];
   pigment=[m[0]*f[0],m[1]*f[1],m[2]*f[2],m[3],m[4]];
  }
  colors.set(m,pigment);return pigment;
 };
}
const circle=(n,fn)=>Array.from({length:n},(_,j)=>fn(j*TAU/n,j));
const steps=(count,fn)=>Array.from({length:count+1},(_,j)=>fn(j/count,j));
const local=(a,b=0,c=0)=>[a,b,c];
function frame(origin,axis){
 const A=unit(axis),B=unit(cross(Math.abs(A[2])>.91?[0,1,0]:[0,0,1],A)),C=cross(A,B);
 return (a,b,c)=>add(add(add(origin,A,a),B,b),C,c);
}
// Each piece is a closed or overlapping mesh, including the back faces.
// The rasterizer handles occlusion between fittings, wraps, and the shaft.
function workshop(){
 const points=[],faces=[];
 const vertex=p=>{points.push(p);return points.length-1};
 const triangle=(a,b,c,m)=>faces.push([a,b,c,m]);
 const quad=(a,b,c,d,m)=>{triangle(a,b,c,m);triangle(a,c,d,m)};
 const pigment=(m,i,j)=>typeof m==='function'?m(i,j):m;
 function skin(rows,mat,cap=null,closed=true){
  let last;
  for(let i=0;i<rows.length;i++){
   const next=rows[i].map(vertex),n=next.length;
   if(last)for(let j=0;j<n-(closed?0:1);j++){
    const k=(j+1)%n;quad(last[j],next[j],next[k],last[k],pigment(mat,i-1,j));
   }
   if(cap&&(i===0||i===rows.length-1))for(let j=1;j+1<n;j++)triangle(next[0],next[j],next[j+1],cap);
   last=next;
  }
 }
 function lathe(profile,m,ratio=1,n=12,orient=local){
  skin(profile.map(([a,r,b=0,c=0])=>circle(n,t=>orient(a,b+r*cos(t),c+r*sin(t)*ratio))),m);
 }
 function ring(a,r,w=1,m=brass,orient=local){
  lathe([[a-w*.5,r*.82],[a-w*.31,r],[a+w*.31,r],[a+w*.5,r*.82]],i=>[m===brass?bronze:iron,m,m===brass?gold:m===iron?steel:bright][i],1,12,orient);
 }
 function bulb(pos,r,m,segments=10){
  let [x,y,z]=pos,[ra,rb,rc]=typeof r==='number'?[r,r,r]:r;
  skin(steps(Math.max(4,segments/2|0),u=>circle(segments,t=>[x+ra*cos(u*PI),y+rb*sin(u*PI)*cos(t),z+rc*sin(u*PI)*sin(t)])),m);
 }
 function tube(path,width,m,n=7){
  let radial;
  const rows=path.map((p,i)=>{
   const A=unit(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]));
   if(!radial||Math.abs(dot(A,radial))>.98)radial=Math.abs(A[2])>.94?[0,1,0]:[0,0,1];
   const side=unit(cross(radial,A));radial=cross(A,side);
   const r=typeof width==='function'?width(i/(path.length-1)):width;
   return circle(n,t=>add(add(p,side,r*cos(t)),radial,r*sin(t)));
  });
  skin(rows,m,pigment(m,0,0));
 }
 function block(lo,hi,m,ch=.0,map=local){
  const [i,j,k]=lo,[a,b,c]=hi;
  const u=clamp(ch,0,Math.min(b-j,c-k)*.48);
  const rim=u?[[j+u,k],[b-u,k],[b,k+u],[b,c-u],[b-u,c],[j+u,c],[j,c-u],[j,k+u]]:[[j,k],[b,k],[b,c],[j,c]];
  skin([i,a].map(x=>rim.map(([y,z])=>map(x,y,z))),m,pigment(m,0,0));
 }
 function grip(a,b,r,m=hide,type=brass){
  lathe([[a,0],[a,r],[a+1,r],[a+(b-a)*.47,r*.93],[b,r],[b,0]],m);
  const count=Math.max(1,Math.round((b-a-1.8)/1.55));
  for(let i=1;i<count;i++){
   const x=a+.9+(b-a-1.8)*i/count,R=r*(1-.055*sin(i*PI/count));
   lathe([[x-.18,R],[x-.02,R+.065],[x+.18,R]],i=>i?m:shadow,1,9,
     (x,y,z)=>[x+y*.23,y,z]);
  }
  ring(a+.55,r+.18,1,type);ring(b-.55,r+.18,1,type);
 }
 function crest(p,r,col=gold,n=8,face=1){
  const [x,y,z]=p;
  for(let j=0;j<n;j++){
   const t=j*TAU/n,pt=(a,b,h)=>vertex([x+a*cos(t)-b*sin(t),y+a*sin(t)+b*cos(t),z+face*h]);
   const a=pt(0,-r*.155,.02),b=pt(0,r*.155,.02),c=pt(r,0,0),d=pt(r*.3,0,.24);
   triangle(a,d,c,col);triangle(b,d,c,brass);triangle(a,d,b,col);
  }
 }
 return {points,faces,skin,lathe,ring,bulb,tube,block,grip,crest};
}


// Flat-backed and double-edged blades share a ground ridge, not an outline.
// The profile stations carry thickness to the tip and control distal taper.
function blade(M,stations,single=false){
 const facets=single?
  [[-1,.58],[-.93,.86],[-.35,1],[.69,.55],[1,0],[.69,-.55],[-.35,-1],[-.93,-.86],[-1,-.58]]:
  [[-1,0],[-.9,.24],[-.045,1],[.02,1],[.89,.24],[1,0],[.89,-.24],[.025,-1],[-.045,-1],[-.9,-.24]];
 const mats=single?[bright,flank,steel,bright,bright,steel,flank,bright,iron]:
  [bright,steel,bright,flank,steel,bright,flank,bright,steel,bright];
 M.skin(stations.map(([x,w,h,b=0])=>facets.map(([u,v])=>[x,b+u*w,h*v])),(_,j)=>mats[j]);
}
function pommel(M,x,r,gem=null){
 const ring=frame([x,0,0],[0,0,1]);
 const p=[[-.62,0],[-.53,.57],[-.52,.67],[-.62,.73],[-.57,.88],[-.32,1],[.32,1],[.57,.88],[.62,.73],[.52,.67],[.53,.57],[.62,0]];
 M.lathe(p.map(([z,w])=>[z*r,w*r]),i=>[bronze,brass,gold,brass,brass,bronze,brass,brass,gold,brass,bronze][i],1,16,ring);
 for(const s of [-1,1]){
  if(gem)M.bulb([x,0,s*.55*r],[.59*r,.59*r,.25*r],gem);
  else M.crest([x,0,s*.64*r],.62*r,gold,8,s);
 }
}
function quillons(M,x,w,r,rise,color,balls=true){
 M.skin(steps(20,t=>{
  const e=(2*t-1),k=Math.abs(e),s=r*(1-.47*k);
  return circle(12,p=>[x+rise*k**4+s*cos(p),e*w,(s+.59)*sin(p)]);
 }),color,color);
 if(balls)for(const h of [-1,1])M.bulb([x+rise,h*w,0],r*.97,color);
}
function sword(M,k,F,B){
 const {lathe,ring,grip,tube,bulb}=M;
 const great=k==='w2',short=k==='w0',dagger=k==='w14',rapier=k==='rapier';
 const guard=great?10.2:short?6.8:dagger?6.2:rapier?7.4:8.6;
 const wheel=k==='w1'||k==='arming'||short||dagger;
 const tex=great||short?navy:dagger?teal:k==='arming'?oxblood:hide;
 const trim=dagger?steel:brass;
 const r=short?3.24:dagger?2.55:2.63;
 grip(-B+(wheel?r*1.57:2.85),guard-.45,rapier?1.59:1.84,tex,trim);
 if(wheel)pommel(M,-B+r,r,dagger?jade:k==='arming'?ruby:null);
 else{
  bulb([-B+1.86,0,0],[1.86,1.46,1.46],great?steel:brass);
  ring(-B+3.26,1.62,.88);
 }
 if(rapier){
  quillons(M,guard,6.8,.83,.36,brass);
  // A double swept basket stands proud of the fingers.
  for(const side of [-1,1]){
   tube(steps(20,t=>[7-14.1*t,side*(5.7*sin(PI*t)**.74+1.2),2.2*sin(2*PI*t)]),.58,brass);
   tube(steps(16,t=>[5-10*t,4.9*cos(PI*t),side*4.23*sin(PI*t)]),.49,brass);
  }
  lathe([[6.6,1.5],[7.45,2.12],[10.2,.94]],i=>i?gold:brass);
  blade(M,[[9,1.3,.69],[29,1.12,.57],[81,.77,.38],[F,0,0]]);
  return;
 }
 if(short||great){
  quillons(M,guard,short?7.2:14.3,1.33,short?1.16:2.75,brass,false);
  for(const s of [-1,1]){
   tube(steps(13,t=>{
    const a=t*PI*1.65-.5*PI,r=short?1.45:2.76;
    return short?[guard+1.16+r*(1+sin(a)),s*(7.2+r*cos(a)),0]:
     [guard+1+2.7*t+r*(1+sin(a)),s*(4.7+r*cos(a)),0];
   }),t=>.88-.39*t,brass);
   if(great)bulb([guard+2.65,s*14.3,0],1.04,steel);
  }
 }else if(k==='arming'||dagger){
  quillons(M,guard,dagger?6.6:8.4,1.02,-.1,trim,false);
  for(const s of [-1,1])bulb([guard,s*(dagger?6.6:8.4),0],[1.26,1,1.24],trim);
 }else quillons(M,guard,10,1.18,1.6,brass);
 const w=great?3.82:short?3.85:dagger?1.55:k==='arming'?2.36:2.85;
 lathe([[guard-.34,w],[guard+.94,w],[guard+1.5,w*.88],[guard+(great?7:4.9),0]],i=>[bronze,gold,trim][i],.63);
 if(short){
  blade(M,[[guard,2.9,.56],[16,3.63,.65],[25,3.97,.65],[38,3.23,.5],[45,1.99,.31],[F,0,0]]);
 }else{
  const reach=F-guard;
  blade(M,[[guard+.4,w,.69],[guard+reach*.12,w*.978,.65],[guard+reach*.69,w*.71,great?.62:.51],
   [guard+reach*.89,w*.48,great?.46:.39],[guard+reach*.964,w*.27,great?.31:.26],[F,0,0]]);
 }
 if(k==='arming'||dagger||great){
  for(const s of [-1,1]){
   if(great)bulb([guard+.2,0,s*2],[1.42,1.42,.86],blue);
   for(let i=0;i<(dagger?3:5);i++){
    const a=guard+3+i*(dagger?1.82:2.79);
    tube([[a,0,s*.71],[a+1.02,-w*.34,s*.57],[a+1.95,0,s*.72],[a+1.02,w*.34,s*.57],[a,0,s*.71]],.112,brass,4);
   }
  }
 }
}
function curved(M,k,F,B){
 const saber=k==='w15',m=saber?navy:walnut;
 M.lathe([[-B,0],[-B+.57,2.61],[-B+2,2.38],[2,1.79],[7.5,2.19],[8,0]],m,.83);
 for(const a of [-B+1.1,6.92])M.ring(a,2.57,.91,saber?iron:brass);
 for(const s of [-1,1])for(const x of [-6.75,-1,4.6])M.bulb([x,0,s*1.68],.51,saber?bright:brass);
 if(saber)M.tube(steps(16,t=>[-8+15*t,1.38+3.88*sin(t*PI)**.72,0]),.56,brass);
 const curve=saber?8.4:4.7;
 blade(M,steps(18,t=>{
  const w=(saber?3.33:2.67)*(.95+.17*sin(t*PI))*(1-t**6);
  return [7+(F-7)*t,w,.59*(1-t**5),-curve*t*t+.72*sin(t*PI)];
 }),true);
}
function knife(M){
 M.grip(-4.2,2.05,1.36,oxblood,bronze);
 M.tube(steps(20,t=>[-5.94+1.6*cos(TAU*t),1.6*sin(TAU*t),0]),.46,oxblood);
 for(let i=-3;i<=1;i+=2)for(const s of [-1,1])M.tube([[i-.75,-1,s*1.1],[i+.75,1,s*1.1]],.12,shadow,4);
 blade(M,[[1.87,1.24,.45],[7.4,2.6,.59],[11.8,1.84,.44],[16,0,0]]);
}
function haft(M,B,F,woodType,r=1.8){
 M.lathe([[-B,0],[-B+.5,r],[-B+3,r+.12],[0,r],[F-4,r*.95],[F,r],[F,0]],woodType,.98);
 M.ring(-B+1,r+.19,1.76);
 M.ring(-B+3.16,r+.15,.45);
}
// Poll, cheek, beard, bright edge and socket. Change the section going
// out from the haft instead of cutting a plane to the outline of an axe.
function axeHead(M,x,h,w,heavy,halberd){
 const profile=[
  [heavy?-.5:-.39,heavy?-.33:-.57,heavy?.34:.44,.14],[heavy?-.47:-.35,heavy?-.33:-.57,heavy?.34:.44,.185],[-.18,-.51,.41,.163],
  [0,-.52,.44,.16],[.23,heavy?-.23:-.33,.49,.127],[.41,heavy?-.29:-.4,.56,.103],
  [.57,heavy?-.53:-.64,.69,.078],[.74,heavy?-1.13:-.82,.84,.052]
 ];
 const rows=profile.map(([e,a,b,z])=>steps(12,t=>[x+(a+(b-a)*t)*h,e*w,z*h]));
 for(const [s,z] of [[.09,.043],[.84,.018],[1,.0027]]){
  rows.push(steps(12,t=>{
   const lo=heavy?-1.13:-.82;
   return [x+h*(lo+(.84-lo)*t+(.068+.092*t)*s),(.74+(.072+(heavy?.234:.185)*sin(t*PI))*s)*w,h*z];
  }));
 }
 const face=rows.map(row=>[...row,...row.slice().reverse().map(([a,b,c])=>[a,b,-c])]);
 M.skin(face,(i,j)=>j===12||j===25?iron:i===0?bright:i<4?iron:i>=8?bright:flank,iron);
 M.lathe([[x-.55*h,2.04],[x-.45*h,2.9],[x+.42*h,2.95],[x+.53*h,2.1]],iron);
 for(const s of [-1,1])M.ring(x+s*.44*h,3,.78);
 for(const s of [-1,1]){
  const seat=frame([x,0,0],[0,0,s]);
  M.lathe([[2.45,1.83],[3.19,1.76],[3.33,1.6],[3.42,.64],[3.42,0]],i=>[bronze,gold,brass,bronze][i],1,12,seat);
 }
 if(halberd){
  M.tube(steps(12,t=>[x+2.9*sin(t*PI)-6*t*t,-1-12*t,0]),t=>2.59*(1-t)+.035,steel);
 }else if(!heavy){
  for(const s of [-1,1]){
   const leaf=steps(16,t=>[x+h*.46*(t-.5),w*(.29+.34*t),s*h*(.129-.06*t)]);
   M.tube(leaf,.23,brass,5);
   for(const side of [-1,1])for(const u of [4,8,12]){
    const p=leaf[u];M.tube(steps(6,t=>add(p,[side*2.24*sin(t*2),1.52*t,-s*.12*t])),t=>.22-.14*t,gold,4);
   }
  }
 }
}
function impact(M,k,F,B){
 const heavy=k==='w4'||k==='w6',hammer=k==='w6',mace=k==='w5';
 const base=F-(hammer?12:mace?18:heavy?20:14);
 haft(M,B,base+(hammer?10:mace?7:heavy?16:11),hammer?iron:mace?brass:wood,1.75);
 M.grip(-B+4,heavy?12:9,1.96,hammer?navy:heavy?oxblood:hide);
 M.ring(base-1,2.08,1.68);M.ring(base-3.32,1.99,.7);
 if(hammer){
  M.block([F-12,-10,-4],[F-.4,10,4],iron,1.17);
  for(const s of [-1,1]){
   const p=frame([F-6,0,0],[0,s,0]);
   M.block([6,-5.85,-4.15],[8,5.85,4.15],steel,.95,p);
   M.block([9.5,-6,-4.46],[11.35,6,4.46],steel,1.13,p);
   M.block([11.35,-5.32,-3.79],[11.8,5.32,3.79],bright,.82,p);
   for(const b of [-4,4])M.bulb([F-6,b,s*4],.64,brass);
   M.crest([F-6,0,s*4.12],3.25,gold,6,s);
  }
 }else if(mace){
  const a=F-18;
  M.lathe([[a,1.82],[a+2,2.63],[a+4,3.11],[a+10,3.46],[F-4,2.84],[F-1,.95],[F-1,0]],iron);
  M.ring(a+1.62,2.78,1.26);M.ring(a+3,3.19,.72);M.ring(F-2.41,2.21,1);
  M.bulb([F-1.19,0,0],1.19,brass);
  for(let j=0;j<7;j++){
   const t=j*TAU/7+.14;
   M.skin([[2.72,2.68],[4.1,4.9],[6.8,7.09],[8,7.4],[14.37,5.6],[16,1.73]].map(([i,r])=>
    [[1.59,-1.12],[r*.84,-.63],[r,-.17],[r,.17],[r*.84,.63],[1.59,1.12]].map(([b,c])=>[a+i,b*cos(t)-c*sin(t),b*sin(t)+c*cos(t)])),
    (_,n)=>[iron,steel,bright,steel,iron,iron][n]);
  }
 }else{
  const h=heavy?16.9:11.8;
  axeHead(M,F-h,h,heavy?17.11:15.1,heavy,false);
  M.ring(F-.4*h,2.23,1.1);
 }
}


function pole(M,k,F,B){
 const long=k==='halberd',staff=k==='w8';
 haft(M,B,F-(staff?0:long?18:24),staff?wood:long?blackwood:walnut,staff?1.94:1.72);
 if(staff){
  for(const end of [F-1,F-4.1])M.ring(end,2.15,end>F-2?1.68:.63);
  M.grip(-7,7,1.99,hide);M.grip(39,53,1.99,hide);
  for(const x of [-15,14,32,61])M.ring(x,2.09,.58);
  return;
 }
 if(long){
  M.ring(-19,1.95,1.54);M.ring(56,1.92,1.59);
  M.grip(-7,7,1.89,navy);M.grip(39,53,1.89,navy);
  axeHead(M,F-28,15.55,16.4,true,true);
  M.lathe([[F-23,2.48],[F-19,2.04],[F-17,1.8]],brass);
  M.ring(F-19,2.17,1.3);
  blade(M,[[F-18,2.31,.79],[F-13,1.97,.72],[F,0,0]]);
 }else{
  M.lathe([[F-36,1.78],[F-31,2.14],[F-25,1.87],[F-23,1.11]],iron);
  M.grip(F-39,F-31,1.83,teal);
  M.ring(F-29.7,2.2,1.27);M.ring(F-26.9,2.04,.62);
  blade(M,[[F-25,1.88,.72],[F-20,3.94,.8],[F-17,4.26,.81],[F-9,3.12,.67],[F,0,0]]);
  for(const s of [-1,1])M.tube([[F-26,0,s*.68],[F-21,0,s*.83],[F-6,0,s*.46]],t=>.49*(1-t)+.04,flank,5);
 }
}
function magic(M,k,F,B){
 const {lathe,grip,ring,bulb,tube}=M;
 switch(k){
 case 'w9':{
  // Living wood roots twist into a pair of tapering leaf sprays.
  haft(M,B,F-35,walnut,1.98);
  for(let j=0;j<3;j++){
   const p=j*TAU/3,side=j===2?0:j?1:-1;
   tube(steps(27,t=>{
    const a=p+t*3.6*PI,r=1+t*.86;
    return [F-64+44*t,r*cos(a),r*sin(a)];
   }),t=>1.05+.64*t,j===1?wood:walnut,7);
   if(!side)continue;
   const path=steps(22,t=>[F-23+22*t+2*sin(t*PI),side*(.62+7.2*sin(t*PI)**1.34),.92*sin(t*TAU)]);
   tube(path,t=>1.97*(1-t)+.25,wood,7);
   for(const n of [7,11,15]){
    const [x,y,z]=path[n];
    tube(steps(7,t=>[x+5*t,y+side*3.56*t,z+.29*sin(t*PI)]),t=>1.06*sin(PI*t)+.04,jade,6);
   }
  }
  bulb([F-12,0,0],[6.52,4.35,4.35],jade,14);
  bulb([F-11.9,-1.19,4.09],1.06,spark);
  bulb([F-1.24,0,0],[1.24,.73,.82],brass);
  break;
 }
 case 'w10':{
  haft(M,B,F-34,wine,1.98);
  grip(-7,43,2.17,navy);
  for(const a of [3,33])ring(a,2.39,.72);
  lathe([[F-39,1.91],[F-34,3.07],[F-30,4.52],[F-25,2.61]],brass);
  ring(F-36,3.02,1.36);ring(F-31,4.35,1.04);ring(F-28,3.67,.91);
  lathe([[F-29,0],[F-23,4.21],[F-9,4.62],[F,0]],(i,j)=>j%3===0?quartz:amethyst,1,7);
  for(let j=0;j<3;j++){
   const a=.33+j*TAU/3;
   tube(steps(14,t=>{
    const r=2.09+5.27*sin(t*.84*PI);
    return [F-31+t*22,r*cos(a),r*sin(a)];
   }),t=>1.48*(1-t)+.08,brass);
  }
  break;
 }
 case 'w11':{
  lathe([[-B,0],[-B+2,2.06],[-B+6,2.54],[-13,1.92],[17,2.19],[72,1.83],[F-23,2.54],[F-18,3.1],[F-15,2]],bone);
  grip(F-30,F-20,2.83,hide);
  for(const s of [-1,1]){
   tube(steps(18,t=>[F-18+17.93*t,s*(1+6.88*sin(t*PI*.83)),-1.1*sin(t*TAU)]),t=>(1-t)**.7*4.21+.045,bone,10);
  }
  bulb([F-10.7,0,0],4.3,linen,14);
  ring(F-28,3.21,1.07);ring(F-20,3.54,1.43);
  break;
 }
 case 'w12':{
  haft(M,B,F-19,iron,1.84);
  for(const i of [-B+2,-11,48,F-24]){ring(i,2.39,2.94,bronze);ring(i+.42,2.44,.73)}
  lathe([[F-25,1.89],[F-22,3],[F-19,5.6],[F-17,5.8]],iron);
  lathe([[F-18,4.54],[F-9,4.38]],amber,1,6);
  for(let j=0;j<6;j++){
   const t=j*PI/3;
   tube([[F-18,5*cos(t),5*sin(t)],[F-8,5*cos(t),5*sin(t)]],.68,bronze);
  }
  for(const s of [-1,1])bulb([F-13.48,s*2.48,4*s],[3.16,1.22,.8],spark);
  lathe([[F-9,5.7],[F-7,6.03],[F-4,1.52],[F-3,0]],i=>i===0?brass:iron,1,8);
  ring(F-18.68,5.93,1);ring(F-8,6.04,.94);
  tube(steps(14,t=>[F-2.43+1.91*cos(TAU*t),1.91*sin(TAU*t),0]),.52,iron);
  break;
 }
 case 'w13':{
  lathe([[-B+2,.76],[-B+4,1.53],[3,1.31],[10,1.68],[14,1.09],[19,.78],[F,.1]],heartwood);
  bulb([-B+1.34,0,0],1.34,blue,12);
  ring(-B+2.9,1.65,1.16,steel);ring(-B+4.26,1.69,.58,steel);
  tube(steps(30,t=>{
   const r=1.51-.93*t;
   return [10+11.7*t,r*cos(t*3*PI),r*sin(t*3*PI)];
  }),t=>.39-.19*t,bright,5);
  break;
 }
 }
}
// The back mount is 19 cm from the body axis. Rails and buttoned tabs
// bridge the gap to a padded base against the coat, even in profile.
function backing(M,low,high,w){
 const {block,bulb}=M;
 block([low,-w,-10.25],[high,w,-6.4],walnut,.86);
 for(const s of [-1,1]){
  const b=s*(w-1.43);
  block([low-1.5,b-1.14,-10.28],[high+1.5,b+1.14,-5.43],hide,.57);
  for(const a of [low,high])bulb([a,b,-5.43],.68,brass);
 }
}
function orb(M,{passive,stowed}){
 // The sphere supplies depth and curvature. Its window and sky reflections
 // use the original orb's luminance in view space, independent of camera roll.
 const depth=stowed?2:0;
 M.bulb([10,0,depth],10,glass,36);
 if(!passive)return;
 // A shallow bezel keys the globe into the open palm.
 const mount=frame([0,0,depth],[1,0,0]);
 M.lathe([[-.92,0],[-.82,3.14],[.27,4.67],[1.19,5.41],[1.64,5.82],[1.67,4.63]],
   i=>[bronze,brass,bronze,brass,gold][i],1,18,mount);
 if(!stowed)return;
 backing(M,.44,18.31,6.1);
 // Two arcing straps pass over the sphere, leaving its light exposed.
 for(const s of [-1,1]){
  M.skin(steps(24,t=>{
   const a=(t-.5)*PI*1.49;
   return [[-.86,10.41],[.86,10.41],[.86,9.7],[-.86,9.7]].map(([b,r])=>{
    const u=s*(4.41+1.23*cos(a))+b,R=Math.sqrt(r*r-u*u);
    return [10+R*sin(a),u,depth+R*cos(a)];
   });
  }),(_,j)=>j===0?hide:bronze,hide);
  M.block([1.2,s*3.65-1.3,-7],[18.4,s*3.65+1.3,-3.1],hide,.4);
  M.bulb([10,5.64*s,depth+8.71],.77,brass);
 }
 M.lathe([[9.14,9.89],[9.28,10.53],[10.72,10.53],[10.86,9.89]],i=>i===1?hide:brass,1,28,mount);
 M.tube([[.42,0,-7],[.42,0,depth]],1.14,bronze);
}
function book(M,state){
 const {passive,open,stowed}=state,seat=stowed?0:bookSeat;
 // The lower corners stay on two fixed palms. The covers meet at a central
 // spine, with the page stack tipping over the seam as the volume opens.
 const centre=passive?0:15,span=passive?16:18;
 const tilt=passive?PI/2:.53-.49*open,cs=cos(tilt),sn=sin(tilt);
 const spine=passive?0:-15*Math.tan(tilt);
 const map=passive?((s,u,y,z)=>[y-7,u-8,seat+s*(z-.71)]):(s,u,y,z)=>[centre+s*(u*cs-z*sn),y,spine+u*sn+z*cs];
 for(const s of [-1,1]){
  const leaf=(x,y,z)=>map(s,x,y,z);
  M.block([0,-4,-1.86],[span,18,-.73],oxblood,.27,leaf);
  M.block([.22,-3.56,-.71],[span-.53,17.56,.57],paper,.26,leaf);
  for(const y of [-3.29,17.32]){
   M.block([0,y-.22,-1.94],[span,y+.22,-.61],brass,.043,leaf);
   M.block([span-2.27,y-.68,-1.99],[span+.1,y+.68,-.56],brass,.18,leaf);
  }
  for(const x of [2.1,span-2.05])M.block([x,-2,-1.96],[x+.19,16,-1.83],gold,0,leaf);
  for(const y of [-2.04,16])M.block([2.14,y,-1.96],[span-1.92,y+.19,-1.83],gold,0,leaf);
  for(const z of [-.33,.04,.41]){
   M.tube([leaf(.3,-3.57,z),leaf(span-.5,-3.57,z),leaf(span-.5,17.55,z)],.055,cord,4);
  }
  // Hand-rubbed frontispiece and ruled strokes across each leaf.
  for(let j=0;j<10;j++){
   const y=13.7-j*1.44;
   for(const x of [2.24,8.78]){
    const w=(j%4===3?.59:1)*(4.28+1.31*sin(x+j*2));
    M.block([x,y,.58],[x+w,y+.173,.62],j===0?oxblood:ink,0,leaf);
   }
  }
  M.tube(steps(8,t=>leaf(3+t*10,15.31+.31*sin(t*TAU),.65)),.13,oxblood,4);
  // Raised gilt lozenge and star on each outer cover.
  M.tube([[9,1],[14,7],[9,13],[4,7],[9,1]].map(([x,y])=>leaf(x,y,-1.98)),.18,brass,5);
  for(let j=0;j<8;j++){
   const t=j*TAU/8;
   M.tube([leaf(9,7,-1.97),leaf(9+3.4*cos(t),7+3.4*sin(t),-1.97)],u=>.49*(1-u)+.01,brass,5);
  }
 }
 if(passive){
  M.tube([[-11,-8,seat],[11,-8,seat]],2.54,oxblood,10);
  for(const y of [-9,-5,5,9])M.tube([[y,-8,seat],[y+.55,-8,seat]],2.6,brass,10);
  if(stowed){
   backing(M,-9,9,6.32);
   for(const a of [-6.65,6.65]){
    M.skin(steps(24,t=>{
     const u=TAU*t,b=9.14*Math.sign(cos(u))*Math.abs(cos(u))**.39-.79;
     const z=5.24*Math.sign(sin(u))*Math.abs(sin(u))**.4-1.91;
     return [[a-1.14,b,z],[a+1.14,b,z],[a+1.14,b*.92,z*.87],[a-1.14,b*.92,z*.87]];
    }),(_,j)=>j===0?hide:bronze);
    M.block([a-1.5,2.57,3.21],[a+1.5,5.41,3.73],brass,.22);
    M.block([a-1.06,3.05,3.55],[a+1.06,4.93,3.78],hide,.12);
    M.bulb([a,4.04,3.8],.44,gold);
   }
  }else{
   // The folded volume sits inside the forearm. A leather keeper loops
   // from the near cover around the palm, leaving the fingers exposed.
   M.skin(steps(22,t=>{
    const a=PI*t;
    return [[-1.47,6.8],[1.47,6.8],[1.47,6.25],[-1.47,6.25]].map(([u,r])=>
     [r*cos(a),u,seat-2.61-r*1.74*sin(a)]);
   }),(_,j)=>j===0?hide:bronze,hide);
   for(const s of [-1,1])M.bulb([6.77*s,0,seat-2.65],.69,brass);
  }
  return;
 }
 M.tube([[centre,-4,spine-1],[centre,18,spine-1]],1.44,oxblood,10);
 for(const y of [-2,2,12,16])M.tube([[centre,y,spine-1],[centre,y+.55,spine-1]],1.52,brass,10);
 if(open>.04&&open<.96){
  const a=tilt+(PI-2*tilt)*open,curl=sin(PI*open);
  // The sheet rolls over the spine. Its binding remains fixed while the
  // free corners follow a curved arc. Short ink strokes are part of the leaf.
  const lines=[-3.41];
  for(let j=0;j<10;j++)lines.push(-.5+j*1.48,-.32+j*1.48);
  lines.push(15.15,15.48,17.35);
  const rows=steps(16,t=>lines.map(y=>{
   const arc=a+.58*(t-.47)*curl+.14*curl*(y-7)/10;
   return [centre+16.86*t*cos(arc),y-.43*curl*t*t,spine+.71+16.86*t*sin(arc)+.85*sin(t*PI)];
  }));
  M.skin(rows,(i,j)=>{
   const end=(j%5===0?10:13)+j%3;
   if(j%2===1&&i>1&&i<end&&i!==8)return j===21?oxblood:ink;
   return paper;
  },null,false);
 }
}



function toolMesh(M,k,F,B,state){
 const {tube,ring,grip,lathe,bulb,skin}=M;
 if(k==='farm-hoe'){
  haft(M,B,F-2,cane,1.84);ring(F-10,1.92,.73);
  lathe([[F-7,1.88],[F-6.23,2.43],[F-.5,2.53],[F,1.89],[F,0]],iron);
  M.bulb([F-2.47,0,0],[1.11,2.19,2.76],brass);
  skin([[0,2.41,1.79],[2.5,3.42,1.51],[9.82,5.69,.71],[10.36,5.78,.59],[12,6,.04]].map(([b,w,h])=>
   [[110-h,b,-w],[110+h,b,-w],[110+h,b,w],[110-h,b,w]]),i=>[iron,steel,flank,bright][i],iron);
 }else if(k==='taming-crook'){
  haft(M,B,F-10,cane,1.76);
  grip(-7,8,1.89,teal);ring(10,1.97,.8);
  const end=F-10.5;
  tube(steps(27,t=>[end+8.81*sin(PI*1.19*t),8.81*(1-cos(PI*1.19*t)),0]),t=>1.76-.28*t,cane,10);
  bulb([end-4.95,16.11,0],1.74,brass);
  ring(end-4,2.02,.88);
 }else{
  const bend=state.flex,forward=state.forward;
  const shaft=t=>[forward*t,caneOffset(t,bend),0];
  const radius=t=>.47+.93*(1-t)**1.45;
  grip(-B,-21,1.64,cord);grip(-20,7,1.77,hide);
  tube(steps(30,shaft),radius,cane,10);
  for(const a of [-21,6.55,8.51])ring(a,1.95,.92);
  // Reel foot and knurled drum run under the rod, in the cutting-edge plane.
  M.block([4,1,-.8],[7.36,5,.8],brass,.27);
  const reel=frame([5.62,7.6,0],[0,0,1]);
  lathe([[-2.6,0],[-2.49,5.33],[-1.84,5.49],[-1.82,4.05],[1.82,4.05],[1.84,5.49],[2.49,5.33],[2.6,0]],i=>[bronze,brass,gold,linen,gold,brass,bronze][i],1,14,reel);
  ring(-2.46,4.89,.42,brass,reel);ring(2.46,4.89,.42,brass,reel);
  tube([[5.62,7.6,2.27],[5.62,7.6,3.36],[9,9,3.36],[9,9,5.91]],.58,brass);
  bulb([9,9,5.91],1.19,wood);
  const strand=[[8.4,3.94,0]];
  for(const t of [.12,.32,.5,.66,.8,.91,1]){
   const [a,b]=shaft(t),r=radius(t),h=1.43-.85*t;
   const q=frame([a,b,0],[forward,bend*(1.08*t+1.38*t*t),0]);
   ring(0,r+.18,1.44,bronze,q);
   tube(steps(10,u=>q(0,r+h+h*cos(u*TAU),h*sin(u*TAU))),.19,brass,5);
   strand.push(q(0,r+h,0));
  }
  tube(strand,.095,linen,4);
 }
}


function ranged(M,k,F,B,{load,span,side,prodX,prodZ}){
 const {skin,tube,grip,ring,block,bulb}=M;
 if(k==='w27'){
  // Tiller, separate nut, trigger lever, bolt rail, stirrup and steel prod.
  const sections=[[-14,-5,3,3.9],[-12,-5.26,3.1,4.01],[-7,-3.82,3.1,3.11],
   [-2,-2.43,3.32,2.49],[7,-2.68,3.89,2.62],[15,-3.7,4,3.56],
   [25,-2.42,4,3.7],[38,-2.01,4,2.74],[53,-1.74,4,2.54],[56,-1.75,4,2.57]];
  skin(sections.map(([x,a,b,c])=>[[a+.54,-c],[a,-c+.68],[a,c-.68],[a+.54,c],[b-.46,c],[b,c-.42],
   [b,-c+.42],[b-.46,-c]].map(([y,z])=>[x,y,z])),(_,j)=>j===5?wood:walnut,iron);
  for(const s of [-1,1]){
   block([11,3.84,1.13*s-.43],[55,4.62,1.13*s+.43],steel,.21);
   for(const x of [17,22])bulb([x,.41,3.64*s],.64,brass);
   tube(steps(15,t=>[55+8.63*sin(t*PI/2),1,s*5.06*cos(t*PI/2)]),.37,iron);
   skin(steps(18,t=>{
    const a=prod(t,prodX);
    const r=2.04-1.34*t,d=1.03-.54*t;
    return [[a-r,3.7-d],[a+r,3.7-d],[a+r,3.7+d],[a-r,3.7+d]].map(([x,y])=>[x,y,s*prodZ*t]);
   }),(_,j)=>[iron,bright,flank,steel][j],iron);
   bulb([prodX,4.47,prodZ*s],1.1,brass);
  }
  block([-14,-5.44,-4.07],[-12.69,3.3,4.07],iron,1);
  block([48,-2.03,-3.34],[54,3.42,3.34],iron,.34);
  block([49.11,-2.22,-3.48],[50.21,3.45,3.48],brass,.34);
  block([12.6,2.3,-2.39],[15.05,5.67,2.39],bronze,.34);
  tube([[15,-3,0],[12,-6,0],[5,-6.75,0]],.63,iron);
  tube([[5,-1,0],[6,-4.8,0],[4,-5,0]],.52,brass);
  return;
 }
 // Bending limbs shorten and sweep back as the nock approaches the cheek.
 // The light belly and dark backing meet at the same tip as the string.
 const short=k==='w25';
 const curve=t=>limb(t,short,load,side);
 for(const s of [-1,1]){
  // A short offset in the upper riser gives the arrow a clear line
  // above the knuckles. The brass shelf carries its shaft at 6.8 cm.
  const path=(t,j=0,z=0)=>{
   const height=s*t*span;
   const rest=clamp((height-3.8)/2,0,1)*clamp((18-height)/10,0,1);
   return [height,curve(t)+j,z+2.78*rest];
  };
  const r=t=>1.81-1.34*t+.39*sin(PI*t);
  const stations=steps(30,t=>t);
  if(s===1)for(const a of [3.8,4.8,5.8,6.8,8])stations.push(a/span);
  skin(stations.sort((a,b)=>a-b).map(t=>{
   const w=r(t),h=2.22-1.54*t;
   return [[w*.86,-h*.7],[w,0],[w*.86,h*.7],[.17*w,h],[-w*.66,.82*h],
    [-w,.34*h],[-w,-.34*h],[-w*.66,-.82*h],[.17*w,-h]].map(([j,z])=>path(t,j,z));
  }),(_,j)=>[cane,cane,wood,short?brass:wood,walnut,blackwood,walnut,short?brass:wood,wood][j],brass);
  for(const t of [.16,.19,.927,.96]){
   const p=path(t),basis=frame(p,sub(path(t+.001),path(t-.001)));
   ring(0,r(t)+.14,t>.91?.56:.87,short?brass:oxblood,basis);
  }
  if(short)for(const z of [-1,1]){
   tube(steps(21,t=>{
    const u=.22+t*.34;
    return path(u,.24+.59*sin(t*TAU*1.65),(2.16-1.5*u)*z);
   }),.16,gold,4);
  }
  bulb(path(1),.83,brass);
 }
 grip(-7.67,5.54,2.03,short?oxblood:hide);
 block([5.59,-1.32,-.82],[6.28,1.32,1.58],brass,.2);
 block([5.41,-1.36,.41],[6.11,1.36,2.26],bronze,.13);
}
const ammo=new Map();
function projectile(bolt){
 if(ammo.has(bolt))return ammo.get(bolt);
 const M=workshop(),F=bolt?49:74;
 M.lathe([[0,0],[0,.56],[1.45,.58],[3,.5],[F-5,.52],[F-4,.65]],i=>i===0?oxblood:i===1?brass:cane,1,8);
 M.ring(F-5,.76,1.14,iron);
 M.lathe([[F-5,.53],[F-4,1.04],[F-4.6,1.66],[F,0]],i=>i===0?brass:i===1?iron:steel,.61,4);
 for(let j=0;j<3;j++){
  const a=TAU*j/3;
  M.skin([[1.9,.58],[2.7,1.84],[bolt?6:9,1.43],[bolt?8:11,.42]].map(([u,r])=>
   [.28,r].map(z=>[u,z*cos(a),z*sin(a)])),j?linen:oxblood,null,false);
 }
 const shape={id:bolt?'bolt':'arrow',points:M.points,faces:M.faces};
 ammo.set(bolt,shape);return shape;
}
function stroke(g,projected,color,width){
 g.beginPath();
 for(const p of projected)g.lineTo(p[0],p[1]);
 g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function drawRange(g,{k,r,q},point,look){
 const p=r.string.map(v=>point(v));
 const thin=Math.min(1.32,.56/Math.max(.1,hypot(g.getTransform().a,g.getTransform().b)));
 g.save();g.lineJoin='round';
 stroke(g,p,'#463324',Math.max(.41,thin));
 stroke(g,p,'#b79460',.16);
 g.restore();
 if(!r.projectile)return;
 const {tail,tip}=r.projectile;
 const dir=unit(sub(tip,tail));
 let edge=k==='w27'?q.B:q.A;
 if(Math.abs(dot(dir,edge))>.95)edge=Math.abs(dir[1])<.84?[0,1,0]:[0,0,1];
 stamp(g,projectile(k==='w27'),camera(basis(tail,dir,edge),point),look.material||'Original');
}
function trail(g,k,r,point){
 const a=k==='w16'?r.grip:r.projectile.tail;
 const from=point(add(a,r.travel,-17)),to=point(a);
 if(hypot(to[0]-from[0],to[1]-from[1])<.5)return;
 const grad=g.createLinearGradient(from[0],from[1],to[0],to[1]);
 grad.addColorStop(0,'rgba(154,99,46,0)');grad.addColorStop(1,'rgba(154,99,46,.68)');
 g.save();stroke(g,[from,to],grad,1.08);g.restore();
}
function study(k,amount=0){
 if(empty(k))return null;
 const z=[0,0,1],y=[0,1,0],u=clamp(amount,0,1);
 const tool={key:k,origin:[0,0,0],axis:y,edge:z,support:metrics(k).support,open:u,flex:0,passive:false};
 if(k==='w27'){tool.axis=z;tool.edge=y;if(u===1)tool.gone=true}
 if(bow(k))tool.draw=[0,restHeight,-(k==='w25'?14:18)-u*(k==='w25'?46.35:49)];
 if(k==='rod')tool.flex=-31*u;
 if(k==='off-book'){tool.axis=z;tool.edge=[-.67,.75,0]}
 return tool;
}


const meshes=new Map(),tiles=new Map();
let pixels=0;
function mesh(k,state){
 const key=k+'|'+Object.values(state).filter(v=>!Array.isArray(v)).join(',');
 if(meshes.has(key))return meshes.get(key);
 const M=workshop(),{front:F,back:B}=metrics(k);
 switch(k){
  case 'w0':case 'w1':case 'w2':case 'arming':case 'rapier':case 'w14': sword(M,k,F,B);break;
  case 'falchion':case 'w15':curved(M,k,F,B);break;
  case 'w16':knife(M);break;
  case 'w3':case 'w4':case 'w5':case 'w6':impact(M,k,F,B);break;
  case 'w7':case 'w8':case 'halberd':pole(M,k,F,B);break;
  case 'w9':case 'w10':case 'w11':case 'w12':case 'w13':magic(M,k,F,B);break;
  case 'rod':case 'farm-hoe':case 'taming-crook':toolMesh(M,k,F,B,state);break;
  case 'off-book':book(M,state);break;
  case 'off-orb':orb(M,state);break;
  case 'w25':case 'w26':case 'w27':ranged(M,k,F,B,state);break;
  default:throw Error('Missing model for '+k);
 }
 const model={id:key,points:M.points,faces:M.faces};
 if(meshes.size>=72)meshes.delete(meshes.keys().next().value);
 meshes.set(key,model);return model;
}
function poseModel(look,t){
 const k=itemFor(look,t);
 if(!t||empty(k)||k==='w16'&&t.gone)return null;
 const reg=registration(k,t);
 if(k==='w16'&&t.flight)reg.q=basis(add(t.origin,reg.q.A,-4),reg.q.A,reg.q.B);
 return {...reg,k,model:mesh(k,reg.state)};
}
function camera(q,point){
 const O=vector(point(q.O));
 const axis=v=>sub(vector(point(add(q.O,v))),O);
 const A=axis(q.A),B=axis(q.B),C=axis(q.C);
 if(Math.abs(dot(cross(A,B),C))<1e-6)throw Error('Collapsed equipment projection');
 return {O,A,B,C};
}
function bounds(look,t,point){
 const p=poseModel(look,t);
 if(!p)return null;
 const {model,q,r}=p,{O,A,B,C}=camera(q,point);
 let x=Infinity,y=Infinity,X=-Infinity,Y=-Infinity;
 const include=(i,j,pad=0)=>{
  x=Math.min(x,i-pad);y=Math.min(y,j-pad);X=Math.max(X,i+pad);Y=Math.max(Y,j+pad);
 };
 for(const [a,b,c] of model.points)
  include(O[0]+A[0]*a+B[0]*b+C[0]*c,O[1]+A[1]*a+B[1]*b+C[1]*c);
 for(const v of r.string||[]){const pp=point(v);include(pp[0],pp[1],.44)}
 if(r.projectile){
  if(r.flight){const pp=point(add(p.k==='w16'?r.grip:r.projectile.tail,r.travel,-17));include(pp[0],pp[1],.8)}
  for(const v of [r.projectile.tail,r.projectile.tip]){const pp=point(v);include(pp[0],pp[1],2.5)}
 }
 return [x-1,y-1,X+1,Y+1];
}
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
// Edge-on weapons can be narrower than a destination pixel. These filters
// alter lighting and subpixel coverage only, keeping the original projection.
const bladeTile=id=>/^(w[012]|w1[456]|falchion|arming|rapier)\|/.test(id);
const ammoTile=id=>id==='arrow'||id==='bolt';
function inkEdges(d,z,w,model,scale,px,top,C){
 const arrow=ammoTile(model.id),blade=bladeTile(model.id);
 const blend=arrow||blade?clamp((5.8-scale)/2.6,0,1):0;
 const sky=arrow?[255,211,123]:[188,204,219],low=arrow?[110,72,38]:[63,63,63];
 const rim=scale<7?.28:.49;
 for(let i=w+1;i<z.length-w-1;i++){
  if(z[i]===-Infinity)continue;
  const left=z[i-1]===-Infinity,right=z[i+1]===-Infinity;
  if(!left&&!right&&z[i-w]!==-Infinity&&z[i+w]!==-Infinity)continue;
  const y=-((i/w|0)+top+.5)/px;
  if(blend>0&&(arrow||y>8)&&(left||right)){
   // Cool reflection on one metal bevel, amber light along the arrow shaft.
   const gleam=arrow?1:.86+.14*cos(.083*y+1.5*C[2])**2;
   for(let j=0;j<3;j++){
    const v=d[4*i+j];
    const edge=left?Math.min(255,sky[j]*gleam+.21*v):Math.max(low[j],.51*v);
    d[4*i+j]=v*rim*(1-blend)+edge*blend;
   }
  }else for(let j=0;j<3;j++)d[4*i+j]*=rim;
 }
}
// A compact z-buffer in a linear camera transform. Rotate the scratch tile
// along the long axis to keep spears and edge-on blades inexpensive.
function bake(model,{A,B,C},finish,scale){
 const angle=Math.atan2(A[0],-A[1]),co=cos(angle),si=sin(angle);
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 const vertices=model.points.map(([a,b,c])=>{
  const x=A[0]*a+B[0]*b+C[0]*c,y=A[1]*a+B[1]*b+C[1]*c;
  const u=x*co+y*si,v=y*co-x*si;
  x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v);
  return [u,v,A[2]*a+B[2]*b+C[2]*c,a,b,c];
 });
 const px=Math.min(scale,Math.sqrt(480000/Math.max(1,(x1-x0)*(y1-y0))));
 const left=Math.floor(x0*px)-2,top=Math.floor(y0*px)-2;
 const w=Math.ceil((x1*px-left+2)/2)*2,h=Math.ceil((y1*px-top+2)/2)*2;
 for(const p of vertices){p[0]=p[0]*px-left;p[1]=p[1]*px-top;p[2]*=px}
 const ctx=modelFull(w,h),im=ctx.createImageData(w,h),d=im.data,z=new Float32Array(w*h).fill(-Infinity);
 const shade=palette(finish),light=[-.36*co-.8*si,.36*si-.8*co,.48];
 const tint=glassTint[finish],binding=model.id.startsWith("off-book|"),folded=model.id.startsWith("off-book|true");
 const runed=finish==='Runed',engraved=finish==='Carved';
 for(const [ia,ib,ic,pigment] of model.faces){
  const a=vertices[ia],b=vertices[ib],c=vertices[ic];
  const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],det=x*v-u*y;
  if(Math.abs(det)<.000001)continue;
  const n=cross([x,y,b[2]-a[2]],[u,v,c[2]-a[2]]),len=Math.sign(det)*hypot(...n);
  const m=shade(pigment),diffuse=dot(n,light)/len,nz=n[2]/len;
  const glint=Math.max(0,(diffuse+nz)/1.72)**16*m[3]*69;
  const base=m[4]===4?1.14:m===paper?.9+.19*diffuse+.04*nz:.7+.47*diffuse+.09*nz;
  const texture=patinas[m[4]===1?1:m[4]===2?2:0];
  const grain=m[4]===1?.66:m[4]===2?.71:.46+.59*m[3];
  const xmin=Math.floor(Math.min(a[0],b[0],c[0])),xmax=Math.ceil(Math.max(a[0],b[0],c[0]));
  const ymin=Math.floor(Math.min(a[1],b[1],c[1])),ymax=Math.ceil(Math.max(a[1],b[1],c[1]));
  const decorate=(engraved||runed)&&m[4]!==undefined&&m[4]<3;
  for(let j=ymin;j<ymax;j++)for(let i=xmin;i<xmax;i++){
   const X=i+.5-a[0],Y=j+.5-a[1],s=(X*v-Y*u)/det,t=(Y*x-X*y)/det,r=1-s-t;
   if(s<-.00001||t<-.00001||r<-.00001)continue;
   const k=j*w+i,f=r*a[2]+s*b[2]+t*c[2];if(f<z[k])continue;
   z[k]=f;
   const axial=r*a[3]+s*b[3]+t*c[3],broad=r*a[4]+s*b[4]+t*c[4],deep=r*a[5]+s*b[5]+t*c[5];
   const row=Math.floor(axial*(m[4]===1?2.9:5.8)),col=Math.floor(broad*6.6+deep*4.5);
   const variation=texture[(row&63)*16+(col&15)],scratch=texture[((row>>4)&63)*16+((13*col)&15)];
   const tone=base+grain*(variation*.82+scratch*.22)/201,at=k*4;
   let red=m[0]*tone+glint,green=m[1]*tone+glint*.95,blue=m[2]*tone+glint*.84;
   if(decorate){
    const h=Math.abs((Math.abs(axial+1013)%5)-2.5);
    const a1=binding?Math.abs(broad-(folded?0:7))-(folded?6.6:9.13):m[4]===0?broad:Math.sin(Math.atan2(broad,deep)*2)*1.8;
    if(h<1.68&&Math.abs(h*.57+Math.abs(a1)-.96)<.18){
     if(runed){red+=35;green+=115;blue+=121}
     else {red*=.55;green*=.57;blue*=.61}
    }
   }
   if(m[4]===3){
    const U=(i+.5+left)/px,V=(j+.5+top)/px;
    const X=(U*co-V*si)*.1-A[0],Y=(V*co+U*si)*.1-A[1];
    const u=clamp(43.5+X*42.9,0,86.99),v=clamp(43.5+Y*42.9,0,86.99);
    const ox=u|0,oy=v|0,at=oy*88+ox,du=u-ox,dv=v-oy;
    const row1=orbLight[at]*(1-du)+orbLight[at+1]*du;
    const row2=orbLight[at+88]*(1-du)+orbLight[at+89]*du;
    const curve=Math.sqrt(Math.max(0,1-X*X-Y*Y));
    const hue=16*curve,lum=(row1*(1-dv)+row2*dv-142)*1.13+142+curve*5;
    red=lum-hue*.83;green=lum+hue*.07;blue=lum+hue;
    if(tint){
     const absorb=curve*clamp((260-lum)/92,0,1);
     red+=tint[0]*absorb;green+=tint[1]*absorb;blue+=tint[2]*absorb;
     if((engraved||runed)&&curve>.5){
      const rho=hypot(X,Y),angle=Math.atan2(Y,X);
      const mark=Math.min(Math.abs(rho-.53),Math.abs(rho-.33-.16*cos(8*angle)));
      const glint=clamp(.022-mark,0,.01)*100;
      red+=glint*(runed?35:-52);green+=glint*(runed?98:-53);blue+=glint*(runed?111:-49);
     }
    }
   }
   d[at]=red;d[at+1]=green;d[at+2]=blue;d[at+3]=255;
  }
 }
 // Retain one frontmost projected depth per tile pixel. Depth excludes
 // translation so the same orientation can be reused at another position.
 const depth=new Float32Array(w*h/4);
 for(let i=0,r=0;r<h;r+=2)for(let col=0;col<w;col+=2){
  const offset=r*w+col;
  depth[i++]=Math.max(z[offset],z[offset+1],z[offset+w],z[offset+w+1])/px;
 }
 inkEdges(d,z,w,model,scale,px,top,C);
 ctx.putImageData(im,0,0);
 const half=modelHalf(w/2,h/2);
 half.drawImage(ctx.canvas,0,0,w,h,0,0,w/2,h/2);
 const tile=half.getImageData(0,0,w/2,h/2);
 return {tile,angle,depth,left:left/px,top:top/px,w:w/px,h:h/px,area:w*h/4};
}
function tileFor(model,cam,finish,zoom){
 // Keep the display-to-tile ratio close to unity. A dense minimum tile
 // caused dropped edges on thin objects in WebKit at one pixel per cm.
 const {A,B,C}=cam,scale=clamp(scalar(zoom)*2.48,2.16,15);
 const key=[model.id,finish,scale,...[...A,...B,...C].map(v=>Math.round(v*1e5))].join('|');
 let image=tiles.get(key);
 if(!image){
  image=bake(model,cam,finish,scale);
  while(tiles.size&&(tiles.size>=96||pixels+image.area>700000)){
   const oldest=tiles.keys().next().value;pixels-=tiles.get(oldest).area;tiles.delete(oldest);
  }
  pixels+=image.area;
 }else tiles.delete(key);
 tiles.set(key,image);
 return image;
}
function relief(look,t,point,zoom=1){
 const part=poseModel(look,t);
 if(!part)return null;
 const cam=camera(part.q,point);
 const {tile,depth,left,top,w,h,angle}=tileFor(part.model,cam,look.material||'Original',zoom);
 const [x,y,z]=cam.O;
 return {x,y,z,angle,left,top,w,h,width:tile.width,height:tile.height,depth};
}
function stamp(g,model,cam,finish){
 const {O}=cam,T=g.getTransform(),image=tileFor(model,cam,finish,hypot(T.a,T.b));
 g.save();g.translate(O[0],O[1]);g.rotate(image.angle);
 const {tile,left,top,w,h}=image;
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';
 patchImage(g,tile,left,top,w,h);
 const zoom=hypot(T.a,T.b),arrow=ammoTile(model.id);
 const roll=arrow?1:bladeTile(model.id)?clamp(1.55-Math.abs(cam.C[2])*2.5,0,1):0;
 const light=roll*clamp((2.1-zoom)*1.1,0,1);
 if(light>0&&zoom>0){
  // Two symmetric samples across the tile. WebKit can otherwise drop
  // a narrow shaft between rows when reducing the field view to 72 px.
  const shift=.32*clamp((1.72-zoom)*2.0,0,1)/zoom;
  g.globalAlpha*=light*(arrow?.68:.93);
  patchImage(g,tile,left-shift,top,w,h);
  patchImage(g,tile,left+shift,top,w,h);
 }
 g.restore();
}
function draw(g,look,t,point){
 const part=poseModel(look,t);
 if(!part)return;
 const {k,q,r,model}=part,cam=camera(q,point);
 if(r.flight&&r.projectile)trail(g,k,r,point);
 const behind=bow(k)&&cam.C[2]>0;
 if(r.string&&behind)drawRange(g,part,point,look);
 stamp(g,model,cam,look.material||'Original');
 if(r.string&&!behind)drawRange(g,part,point,look);
}
async function init(){for(const k of keys)metrics(k)}
function clear(){bends.clear();ammo.clear();meshes.clear();tiles.clear();pixels=0}
return {init,study,draw,relief,metrics,inspect,tip,bounds,keys,materials,clear};
})();



;
// W26 wearable studies. Joint coordinates use projected cm. All source landmarks
// below refer to the *unscaled* turn or cut painting, in native pixels.
const colorIndex={Brown:1,Black:0,Blond:3,Silver:4,Auburn:2,White:5,Chestnut:6};
const Wardrobe=(()=>{
'use strict';
const {shade,plates,faceplate,guardBack,hems,rearHems,shell,elbow,off,angle,mix,dist,down}=CutPlate.kit;
const {canvas}=CutPaint,rad=Math.PI/180,sat=v=>Math.max(0,Math.min(v,1));
const suits=['plate','knight','sunburst','gothic','milanese','chain','leather','studded','tunic','work','courier','embroidered','robe','hood','death'];
const hats=['none','leather','wool','steel','head-1','head-3','head-4','head-5','dojo-8'];
const styles={Loose:'loose',Short:'short',Tied:'gathered',Shaggy:'shaggy',Bald:'bald',Braid:'braid'};
const gloves=['Outfit','Bare','Leather','Thief','Plated','Gilded','Corrigan'];
// Brasswake field identity shade ramps. Interpolate each channel without
// flattening painted highlights, shadows, or the transparent outside fringe.
function gradient(stops,colors){
 return Array.from({length:256},(_,v)=>{
  if(v>=stops.at(-1))return colors.at(-1);
  const j=Math.max(1,stops.findIndex(l=>l>=v));
  const k=(v-stops[j-1])/(stops[j]-stops[j-1]);
  return colors[j-1].map((a,c)=>a+k*(colors[j][c]-a))
 })
}
const skinStops=[0,70,110,155,205,245,255];
const skin={
 Light:gradient(skinStops,[[43,23,20],[113,73,61],[161,111,92],[211,157,133],[242,199,174],[253,230,214],[255,238,225]]),
 Dark:gradient(skinStops,[[25,13,11],[79,42,31],[119,68,49],[156,98,72],[194,133,104],[231,174,146],[245,194,166]]),
 deep:gradient(skinStops,[[24,13,9],[72,40,25],[108,65,40],[145,94,59],[187,129,91],[227,172,136],[243,192,159]])
};
const cloth=(a,b,c)=>gradient([0,34,105,201,255],[[9,6,8],a,b,c,[255,251,223]]);
const dyes={
 Original:null,Indigo:cloth([19,26,47],[55,85,143],[162,194,227]),
 Moss:cloth([21,30,18],[84,104,57],[178,198,131]),Wine:cloth([47,13,20],[149,48,58],[222,133,129]),
 Ochre:cloth([43,26,11],[159,100,36],[245,194,97]),Plum:cloth([38,21,41],[117,68,130],[214,164,214]),
 Slate:cloth([20,27,32],[84,103,111],[181,198,193]),Ivory:cloth([56,44,35],[195,171,126],[255,243,205])
};
function options(sex){
 return {suits:[...suits],hair:Object.keys(styles).filter(k=>sex==='w'||k!=='Braid'),colors:Object.keys(colorIndex),hats:[...hats],dyes:Object.keys(dyes),gloves:[...gloves]}
}
const files=new Map(),bodies=new Map(),identities=new Map(),sets=new Map();
function remember(map,key,val,max){
 map.delete(key);map.set(key,val);
 if(map.size>max)map.delete(map.keys().next().value);
 return val
}
function memo(map,key,size,task){
 if(map.has(key))return remember(map,key,map.get(key),size);
 const work=task().catch(error=>{if(map.get(key)===work)map.delete(key);throw error});
 return remember(map,key,work,size)
}
// A robe, gloves, face and trousers can request more than six files before
// the first one resolves. Keep outstanding work findable until it settles.
const opening=new Map(),photoLimit=6;
async function photo(file,w,h,pack){
 if(opening.has(file))return remember(files,file,opening.get(file),photoLimit);
 const work=memo(files,file,photoLimit,async()=>{
  const im=await bitmap(file+'.webp');
  if(im.width!==w||im.height!==h){
   im.close?.();
   throw Error('Wrong W26 dimensions at '+file)
  }
  if(!pack)return im;
  // A packed photo owns this decode. Full turns and face sheets can still
  // be borrowed by fitted outfits and must keep their original lifetime.
  try{return pack(im)}finally{im.close?.()}
 });
 opening.set(file,work);
 try{return await work}finally{opening.delete(file)}
}
function cutCells(im){
 const c=canvas(852,256),g=c.getContext('2d',{willReadFrequently:true});
 g.drawImage(im,0,512,852,256,0,0,852,256);
 return c
}
function handCells(im){
 // The doll is shared. Preserve each native fist and palm in its own row.
 const c=canvas(160,144),g=c.getContext('2d',{willReadFrequently:true});
 for(const [x,y,u,v,row] of [[102,329,328,321,0],[538,339,740,335,72]]){
  g.drawImage(im,x-36,y-36,72,72,0,row,72,72);
  g.drawImage(im,u-44,v-36,88,72,72,row,88,72)
 }
 return c
}
function mixPixel(p,i,rgb,k){
 for(let j=0;j<3;j++)p[i+j]+=k*(rgb[j]-p[i+j])
}
const blank=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const projections = {Portrait:0,S:1,SE:2,E:3,NE:4,N:5,NW:4,W:3,SW:2};
function measure(frame,heading,seat={}) {
    const {width:w,height:h,data:p} = frame;
    const [l,t,r,b] = seat.bounds || [0,0,w,h];
    const front = projections[heading] === 1 || projections[heading] === 5;
    let top=b,bottom=t,first;
    for (let y=t;y<b;y++) {
      let run=0;
      for (let x=l;x<r;x++) {
        if (p[(y*w+x)*4+3]<105) {run=0;continue;}
        top=Math.min(top,y);
        bottom=y;
        run++;
        if (!first && run >= Math.max(3,(seat.bodyHeight || (b-t)*.68)*.054)) {
          let end=x;
          while(end+1<r && p[(y*w+end+1)*4+3]>=105) end++;
          first={x:(x-run+1+end)/2,y};
        }
      }
    }
    if (!first) return null;
    const height=seat.bodyHeight || bottom-top+1;
    const size=seat.h || height*(heading==='Portrait'?.142:front?.182:.175);
    const y=seat.y ?? Math.max(top,first.y-size*.10);
    // Use crown runs above shoulder level. Hands and tools can cross the
    // row, so accept only contiguous runs near the expected skull.
    const guess=seat.x ?? first.x;
    let total=0,n=0;
    for (let j=Math.ceil(y+.12*size);j<y+.51*size;j++) {
      let a=Math.round(guess),z=a;
      if (p[(j*w+a)*4+3]<95) continue;
      while(a>l && p[(j*w+a-1)*4+3]>95) a--;
      while(z+1<r && p[(j*w+z+1)*4+3]>95) z++;
      if (z-a > size*.38 && z-a < size*1.15) {total+=(a+z)/2;n++;}
    }
    return {x:seat.x ?? (n ? total/n : guess),y,h:size,bodyHeight:height,angle:seat.angle || 0};
  }
function namedHead(image,index,heading,name) {
    const out=blank(248,344),g=out.getContext('2d');
    g.drawImage(image,(index-1)*248,0,248,344,0,0,248,344);
    const frame=g.getImageData(0,0,248,344);
    const seat=measure(frame,heading);
    if (!seat) return null;
    // Preserve the entire head, including facial hair and spectacles.
    const plume=name==='scrivener-hale-quarto';
    const beard=['old-pell-marrow','oswin-gale'].includes(name) && index<=3;
    // W33 Hale Quarto has an asymmetric plume and a raised crown.
    // The two long beards continue below the jaw to the chest.
    const x=plume?[129,126,123,124,124][index-1]:seat.x;
    const y=seat.y+(plume?15:0),h=seat.h;
    const p=frame.data;
    for (let i=0;i<p.length;i+=4) {
      const v=(Math.floor(i/992)-y)/h, u=Math.abs((i/4%248)-x)/h;
      let fade=Math.min(1,(1.09-v)*14,((plume?.95:.6)-u-Math.max(0,v-.62)*(plume?1.3:.62))*24);
      if (beard && v>.68 && v<2.1) {
        const dx=(i/4%248-x)/h;
        const center=[0,.19,.43][index-1]+[.03,.09,.04][index-1]*(v-1);
        const edge=.23-Math.max(0,v-1)*.13;
        const strand=Math.min(1, (edge-Math.abs(dx-center))*30, ((index===3?1.67:2.00)-v)*10);
        fade=Math.max(fade,strand);
      }
      p[i+3]*=Math.max(0,fade);
    }
    g.putImageData(frame,0,0);
    return {image:out,x,y,h};
  }
// W33 named portraits have bespoke height, plume and beard allowances.
async function portraitSheet(name,sex){
 return memo(identities,'named/'+name+'/'+sex,3,async()=>{
  const im=await bitmap('named/'+name),c=blank(768,640),g=c.getContext('2d');
  for(let n=1;n<=5;n++){
   const head=namedHead(im,n,['','S','SE','E','NE','N'][n],name);
   if(!head)throw Error('Missing painted portrait');
   const z=(sex==='w'?134:144)/head.h,x=n%3*256,y=Math.floor(n/3)*320;
   g.save();g.beginPath();g.rect(x,y,256,320);g.clip();
   g.drawImage(head.image,x+128-head.x*z,y+86-head.y*z,248*z,344*z);
   g.restore()
  }
  im.close?.();
  return c
 })
}

function identity({sex,face,hair,color,hat,suit}){
 if(hat==='none'&&(suit==='hood'||suit==='death'))hat='head-3';
 const style=hat==='head-1'||hat==='head-3'?'bald':styles[hair];
 const key=[sex,face,style,style==='bald'?'':color,hat].join(':');
 return memo(identities,key,3,async()=>{
  function page(s,tone=face){
   const path=sex==='m'&&hat==='none'&&s!=='shaggy'?'cut-heads/'+tone.toLowerCase()+'-'+s:
    'wardrobe/'+(sex==='m'?'man':'woman')+'-'+tone.toLowerCase()+'-'+s+'-'+hat;
   return photo(path,768,640)
  }
  // The stock Brown head and separate hoods have no hair recolor.
  if(color==='Brown'||style==='bald')return page(style);
  const [img,base]=await Promise.all([page(style),page('bald')]);
  const tile=canvas(768,640),g=tile.getContext('2d',{willReadFrequently:true});
  function pixels(source){
   g.clearRect(0,0,768,640);g.drawImage(source,0,0);return g.getImageData(0,0,768,640)
  }
  const ref=pixels(base).data,im=pixels(img),p=im.data;
  GaitEngine.hair(p,ref,color);
  g.putImageData(im,0,0);return tile
 })
}

// Neutral cloth, blue fabric, red leather and green robes use separate hue
// masks. Keep the brown belt, cuff highlights, buttons, trim and boot leather.
function dyeFabric(g,type,woman,face,dye){
 // Mirror CharacterIdentity.colorGarment on the matching cloth atlas.
 const fabric=dye[0]==='#';
 const stops=fabric&&dye.match(/#[0-9a-f]{6}/gi).map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
 const ramp=stops&&stops.length===3?stops:null;
 const factors=stops&&!ramp&&stops[0].map(c=>type==='work' ? .208+c/331 : type==='courier' ? .104+c/102 : .26+c/136);
 const tint=dyes[dye],chain=type==='chain',death=type==='death',leather=type==='leather'||type==='studded';
 const bare=!(chain||leather),short=type==='tunic'||type==='work';
 const skinMap=bare&&skin[woman&&face==='Dark'?'deep':face];
 if(!skinMap&&!tint&&!fabric)return;
 const im=g.getImageData(0,0,855,1024),p=im.data;
 for(let i=0;i<p.length;i+=4){
  if(!p[i+3])continue;
  const r=p[i],v=p[i+1],b=p[i+2],l=.2126*r+.7152*v+.0722*b;
  const x=i/4%855,row=Math.floor(i/3420),cut=row>=384&&row<640;
  if(x>=528&&row>=640){
   if(skinMap)mixPixel(p,i,skinMap[Math.round(l)],Math.min(sat((r-v-6)/12),sat((v-b-3)/11)));
   continue
  }
  const y=row-(cut?384:row>=640?640:0);
  const xx=x%264;
  const front=row>=640&&x<264,quarter=row<384&&x<264;
  // The shirt has a V-shaped collar. Only the peach-painted skin
  // in the aperture changes tone. The cream fabric and laces use dye.
  const opening=Math.min(14,((woman?133:117)-y)*.55);
  const throat=(short||type==='robe')&&y>(woman?98:80)&&r-v>38&&
   ((front&&Math.abs(xx-132)<opening)||(quarter&&Math.abs(xx-139)<opening));
  const wrist=cut?x>(woman?754:768)&&y<132:
    xx>(woman?116:119)&&xx<169&&row<384&&x>264&&x<528&&y>(woman?217:213);
  let exposed=false;
  if(bare){
   if(cut)exposed=wrist&&(short||x>(woman?779:795));
   else exposed=throat||wrist||short&&y>(woman?178:171)&&y<236&&x>264&&x<528&&row<384&&xx>113&&xx<154
  }
  if(exposed){
   if(skinMap){
    const k=Math.min(sat((r-v-6)/12),sat((v-b-3)/11));
    if(k)mixPixel(p,i,skinMap[Math.round(l*(throat&&face==='Dark'?.77:1))],k)
   }
   continue
  }
  if((!fabric&&!tint)||(!cut&&y>(ramp&&chain?305:death?347:type==='hood'||type==='robe'?321:woman?235:230)))continue;
  let k=0,light=1;
  if(chain){k=sat((b-r-3)/15);light=1.48}
  else if(leather){
   k=sat((r-v-13)/21)*sat((32-(v-b))/10);light=1.29;
   if(type==='studded'){k=sat((r-b-7)/15)*sat((34-(v-b))/18);light=1.53}
  }else if(type==='work'){
   // Work linen is warm ivory. Use the travel hue limits while preserving
   // the exposed rolled sleeves and the leather belt in this projection.
   const hold=cut?sat((r-v-19)/15)*sat((r-2*v+b+1)/13):sat((r-v-31)/12)*sat((r-2*v+b-10)/10);
   k=sat((66-r+v)/20)*sat((97-r+b)/28)*sat((l-66)/32)*(1-hold);light=.66
  }
  else if(type==='embroidered'){k=sat((b-r+8)/16);light=1.43}
  else if(death){k=sat((r-v-6-Math.max(0,v-b)*1.68)/15);light=1.65}
  else if(type==='courier'){k=sat((21-r+v)/13)*sat((51-r+b)/22);light=1.37}
  else if(type==='tunic'){k=sat((v-r+17)/11)*sat((b-r+29)/13);light=1.16}
  else{k=sat((v-r+7)/11)*sat((b-r+16)/15);light=1.46}
  if(ramp){
   const skin=r-b>36&&r-v>18&&v-b>6;
   if(skin||r-b>47||l>235&&!chain)continue;
   if(chain)k=sat((39-r+b)/16);
   else if(leather)k=sat((r-b-8)/15)*sat((44-r+b)/15);
   else k=sat((b-r+32)/20)*sat((229-l)/48)*sat((l-18)/24);
   if(k)GaitEngine.material(p,i,.27*r+.59*v+.14*b,ramp,k)
  }else if(k&&factors){
   const lum=.27*r+.59*v+.14*b;
   for(let j=0;j<3;j++)p[i+j]+=(lum*factors[j]-p[i+j])*k
  }else if(k)mixPixel(p,i,tint[Math.min(255,Math.round(l*light))],k*.93)
 }
 g.putImageData(im,0,0)
}
// The women's turn includes one loose hairstyle in the upper quarter of
// the torso. Extend the adjacent woven rows under the separate head layer.
// Keep the original collar, brooch and emblem in the front centre.
function nape(g,type){
 if(type==='death'||type==='hood')return;
 function extend(x,w,y0,y1){
  const a=g.getImageData(x,y0,w,y1-y0+11),p=a.data;
  const h=y1-y0;
  for(let y=0;y<h;y++){
   const strength=sat((h-y)/4);
   const sy=h+Math.round(10*(h-y)/h);
   for(let j=0;j<w;j++){
    const i=(y*w+j)*4,k=(sy*w+j)*4;
    if(!p[i+3]||!p[k+3])continue;
    const shift=.96+.16*Math.sin(Math.PI*(h-y)/h)-.18*(h-y)/h;
    for(let q=0;q<3;q++)p[i+q]+=strength*(p[k+q]*shift-p[i+q])
   }
  }
  g.putImageData(a,x,y0)
 }
 // N, S, SE, NE, east shoulder.
 extend(264+106,52,640+111,640+(type==='plate'?149:143));
 extend(102,20,640+110,640+137);extend(142,20,640+110,640+137);
 extend(50+54,17,110,136);extend(528+50+52,31,110,142);
 extend(264+50+56,8,110,130);
 if(type==='plate'){
  // Open the closed shoulder sockets in the plated turn. Expand the
  // adjacent strip of breastplate up to the moving pauldron, fading
  // into the original side seam below the arm opening.
  function gusset(start,step,top,count,span){
   const x0=start+(step<0?1-count:0),image=g.getImageData(x0,top,count,52),p=image.data;
   for(let r=0;r<52;r++)for(let offset=count-1;offset>=0;offset--){
    const source=offset*(span-1)/(count-1),lo=Math.floor(source),hi=Math.ceil(source);
    const i=4*(r*count+start-x0+offset*step),a=i+4*(lo-offset)*step,b=i+4*(hi-offset)*step;
    const sh=1-.32*Math.pow(offset/count,1.5);
    const k=sat((52-r)/12);
    for(let c=0;c<3;c++)p[i+c]+=k*((p[a+c]+(p[b+c]-p[a+c])*(source-lo))*sh-p[i+c])
   }
   g.putImageData(image,x0,top)
  }
  gusset(50+86,-1,110,29,10);
  gusset(50+99,1,110,12,6);
  gusset(578+77,1,110,20,6);
  gusset(120,-1,751,16,9);gusset(143,1,751,16,9)
 }
}
function body(id,sex,finish,face,dye){
 const knight=id==='knight',type=knight?'plate':id,plate=!!plates[type],woman=sex==='w';
 const key=[id,sex,plate?finish:dye,plate?'':face].join(':');
 return memo(bodies,key,4,async()=>{
 const dollId=plate||type==='leather'||type==='studded'||type==='chain'?type:'tunic';
 const [turn,cut,doll]=await Promise.all([
   photo((plate?'plate/':'wardrobe/')+type+'-turn',1320,768),
   photo((plate&&!woman?'plate/':'wardrobe/')+type+'-'+sex+'-cut',1136,1280,cutCells),
   photo('wardrobe/'+dollId+'-doll',848,768,handCells)
 ]);
 const ramp=CutPlate.ramps[finish].map(row=>row.match(/../g).map(x=>parseInt(x,16)));
 const tile=canvas(855,1024),g=tile.getContext('2d',{willReadFrequently:true}),sy=woman?384:0;
 // SE, E, NE above three cut cels and the front and back turn below.
 g.drawImage(turn,264,sy,792,384,0,0,792,384);
 g.drawImage(cut,0,384);
 g.drawImage(turn,0,sy,264,384,0,640,264,384);
 g.drawImage(turn,1056,sy,264,384,264,640,264,384);
 // The two larger portrait hand samples occupy an unused corner of
 // the atlas. They share the wearer's metal finish and skin treatment.
 const handRow=woman?72:0;
 g.drawImage(doll,0,handRow,72,72,528,640,72,72);
 g.drawImage(doll,72,handRow,88,72,608,640,88,72);
 if(woman)nape(g,type);
 if(woman&&plate&&type!=='sunburst'){
  const data=g.getImageData(740,465,72,62),u=data.data;
  for(let i=0;i<u.length;i+=4){
   if(!u[i+3])continue;
   for(let j=0;j<3;j++){
    const z=u[i+j];
    u[i+j]=(z*(.69+.23*sat((z-142)/110)))*[1.05,1.01,.96][j]
   }
  }
  g.putImageData(data,740,465)
 }
 if(!plate)dyeFabric(g,type,woman,face,dye);
 else {
 // Same trim protection and Knight treatment as character_portrait.js.
 if(knight||ramp.length){
 let im=g.getImageData(0,0,855,1024),p=im.data;
 for(let i=0;i<p.length;i+=4){
  if(!p[i+3])continue;
  let r=p[i],b=p[i+2],l=.27*r+.59*p[i+1]+.14*b;
  if(ramp.length){
   let area=sat((49-r+b)/17),edge=knight?sat((r-b-21)/14)*sat((l-53)/49):0;
   if(id==='sunburst')area*=sat((30-r+b)/18);
   if(id==='gothic'&&b>r+9&&p[i+1]>r+6)area=0;
   let lum=l*(knight?1-.27*(1-sat((l-165)/86)):1),v=sat((lum-18)/190)*2,k=v<1?0:1;
   for(let q=0;q<3;q++){
    let base=ramp[k][q]+(ramp[k+1][q]-ramp[k][q])*(v-k);
    let shade=base*(.45+.55*sat(lum/27))+(255-base)*sat((lum-210)/46);
    let value=shade*.93+p[i+q]*.07;
    p[i+q]+=area*(value+([1.32,1.04,.66][q]*l-value)*edge-p[i+q])
   }
  }else{
   let neutral=sat((53-Math.abs(r-b))/21),gold=neutral*sat((r-b-22)/13)*sat((l-56)/44);
   let dark=1-.38*neutral*(1-sat((l-172)/77));
   p[i]=r*dark+gold*29;p[i+1]=p[i+1]*dark+gold*16;p[i+2]=b*dark-gold*12
  }
 }
 g.putImageData(im,0,0)
 }
 }
 return tile
 })
}
const handMap={Bare:'tunic',Leather:'leather',Thief:'chain',Plated:'plate',Gilded:'plate',Corrigan:'dojo-5'};
const defaultLook={sex:'m',suit:'plate',finish:'Original',face:'Standard',hair:'Loose',hat:'none',color:'Brown',dye:'Original',gloves:'Outfit'};
function lookup(look){
 const {sex,suit,finish,face,hair,color,hat,dye,gloves}=look;
 return [sex,suit,finish,face,hair,color,hat,dye,gloves,look.named,look.cloth].join(':')
}
async function load(look){
 const chosen={...defaultLook,...look};
 const {sex,suit,finish,face,hair,color,hat,dye,gloves:hand}=chosen,key=lookup(chosen);
 if(sets.has(key)){remember(sets,key,sets.get(key),2);return}
 if(!['m','w'].includes(sex)||!suits.includes(suit)||!hats.includes(hat)||!gloves.includes(hand)||
    !['Standard','Light','Dark'].includes(face)||!options(sex).hair.includes(hair)||
    !Object.hasOwn(colorIndex,color)||!Object.hasOwn(dyes,dye)||!Object.hasOwn(CutPlate.ramps,finish))throw Error('Unknown W26 selection '+key);
 const handId=handMap[hand]||suit,handFinish=hand==='Gilded'?'Gilded Steel':finish;
 const [src,mitt,img,pants,neckTile]=await Promise.all([
  body(suit,sex,finish,face,chosen.cloth||dye),
  handId==='dojo-5'?photo('wardrobe/hands'+(sex==='w'?1:0),627,1254):body(handId,sex,handFinish,face,hand==='Outfit'?(chosen.cloth||dye):'Original'),
  chosen.named?portraitSheet(chosen.named,sex):identity(chosen),
  suits.indexOf(suit)>=12?body('tunic',sex,'Original','Standard','Original'):null,
  identity({...chosen,hair:'Bald',hat:'none',suit:'tunic'})
 ]);
 remember(sets,key,{src,mitt,img,neckTile,pants:pants||src,handId:handId==='knight'?'plate':handId},2)
}
async function init(){await load(defaultLook)}


// Painted knuckle centres on the extended east grip. The last value is the
// hand hanging at the side in the turn painting (x minus 50).
const hands={
 m:{plate:[243,109,94],sunburst:[242,109,87],gothic:[246,108,90],milanese:[241,107,93],chain:[239,106,93],leather:[240,108,92],studded:[239,106,92],
    tunic:[242,106,93],work:[241,106,93],courier:[242,108,93],embroidered:[241,108,93],robe:[243,108,92],hood:[232,112,94],death:[232,112,91]},
 w:{plate:[224,119,91],sunburst:[226,117,90],gothic:[224,117,89],milanese:[223,116,91],chain:[219,117,90],leather:[224,116,92],studded:[224,115,91],
    tunic:[226,114,90],work:[225,115,91],courier:[226,116,90],embroidered:[218,115,92],robe:[226,116,89],hood:[225,116,92],death:[216,117,90]}
};
function make(g,look,p,sheets){
 const chosen={...defaultLook,...look},fit=sheets||sets.get(lookup(chosen));
 if(!fit)throw Error('Load this wardrobe before drawing');
 const {src,img,mitt,handId,pants,neckTile}=fit;
 const {d,neck,belt,a,f}=p,side=d>4?-1:1,face=Math.min(d,8-d);
 const {suit:id,sex}=chosen,type=id==='knight'?'plate':id,woman=sex==='w',plate=!!plates[type],control=plate&&!woman;
 const m=Object.keys(plates).indexOf(type),{k,a:ank,e,c,w,h}=plates[type]||{};
 const long=suits.indexOf(id)>=12;
 let dim=false;
 function part(view,pts,o,t,spin,sx,sy=sx,art=src){
 const dx=view===9?0:view>5?(view-6)*264:view<3?50+264*view:(view-3)*284,dy=view===9?0:view>5?640:view<3?0:384;
 g.save();g.translate(t[0],t[1]);g.rotate(spin);g.scale(sx,sy);g.translate(-o[0],-o[1]);
 g.beginPath();for(let j=0;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1]);g.closePath();g.clip();
 g.drawImage(dim?shade(art):art,-dx,-dy);g.restore()
 }
 function limb(view,pts,A,B,U,V,width,art=src){
 g.save();g.translate(U[0],U[1]);g.rotate(angle(U,V));g.scale(Math.max(3,dist(U,V))/dist(A,B),width);
 part(view,pts,A,[0,0],-angle(A,B),1,1,art);g.restore()
 }

 function head(){
  const tilt=p.tilt??0,n=5-face;
  const [hx,hy]=woman?[[128,147],[128,147],[131,144],[132,153],[128,161]][face]:[[128,153],[129,148],[136,153],[133,158],[128,165]][face];
  g.save();g.translate(p.head[0]+(face===1?2*side:0),p.head[1]);g.scale(side,1);g.rotate(tilt*rad*(face%2?.72:face===2?1:0));
  g.scale(.191,.191);
  g.drawImage(img,n%3*256,Math.floor(n/3)*320,256,320,-hx,-hy,256,320);g.restore()
 }
 // Preserve the approved man's plate sockets, interlocking knees,
 // independent heels and compass-specific ankle cuffs.
 function plateLeg({hip:top,knee:K,ankle:A,foot:F,n}){
 const q=dim?.96:1,side=d>4?-1:1,face=Math.min(d,8-d),front=face>=3;
 // Match the two orthogonal views to the W26 turn painting. Each
 // shin runs along its own painted axis, from the knee to the ankle.
 if(face===0||face===4){
 const view=front?6:7,sign=(n?-1:1)*(front?1:-1);
 const joint=front?[102,265]:[103,266],cuff=front?[99,320]:[101,336];
 limb(view,[96,215,117,215,124,232,123,245,116,264,108,272,94,265,87,247,88,231],[108,214],joint,top,K,sign*.625*q);
 part(view,front?[73,333,86,315,111,314,114,346,107,367,71,367]:[76,326,91,328,113,325,117,357,111,366,79,365],
   cuff,A,0,sign*.606*q,front?.51:.565);
 limb(view,front?[80,264,124,264,120,293,115,326,81,326,80,291]:[81,266,125,266,124,301,116,342,84,342,81,304],
   joint,cuff,K,A,sign*.625*q);
 part(view,[82,257,92,247,105,245,117,249,124,259,122,275,112,front?288:283,90,280,82,273],
   joint,K,down(K,A)*.42+down(top,K)*.32,sign*.562*q,.56*q);
 return
 }
 limb(2,[86,219,112,216,115,241,112,251,105,258,94,262,83,256,79,247,79,232],[96,220],[96,259],top,K,.645*q);
 if(face===1||face===3){
 // Align a quarter-turn knee, calf and boot using their common cuff.
 const v=front?0:2,cap=front?[56,268]:[96,268],seat=front?[49,320]:[94,335];
 if(front)part(0,[88,299,113,297,130,313,149,326,149,339,116,338,88,326],[102,304],A,-.026*side,side*.549*q,.49);
 else part(2,[79,326,109,327,113,333,143,333,142,363,76,365],seat,A,-.24*side,side*.51*q,.48);
 // The opposite pointed Gothic toe reaches x78 at the rear calf.
 // Keep its last two source pixels out of the projected greave.
 limb(v,front?[36,264,76,264,71,293,61,317,55,322,40,322,35,317,30,287]:[78,265,117,265,115,295,107,336,100,340,88,340,81,335,...(m===2?[80,309,78,304]:[]),76,300],
   cap,seat,K,A,side*.56*q);
 part(v,front?[37,260,44,255,55,252,65,252,72,256,77,266,67,284,54,291,38,282,32,271]:[77,262,86,255,99,252,107,253,114,257,121,266,118,280,107,286,82,284,77,275],
   cap,K,down(K,A)*.48+down(top,K)*.32,side*.55*q,.535*q);
 return
 }
 const x=ank[0],y=ank[1],u=k[0],v=k[1];
 part(1,[x-12,y+15,x-7,y+9,x+8,y+2,x+19,y+4,x+47,y+14,x+52,y+31,x+16,y+33,x-16,y+29],[x,358],off(F,-side*5,-2),0,side*.497*q,.47);
 limb(1,[u-20,v-2,u+9,v-5,u+9,v+8,x+14,y-23,x+12,y+3,x+9,y+9,x+1,y+13,x-10,y+11,x-14,y+6,x-15,y-5,x-21,y-35],k,ank,K,A,.55*q*side);
 part(1,[u-18,v-8,u-8,v-13,u+6,v-16,u+15,v-11,u+18,v-5,u+16,v+6,u+10,v+13,u+4,v+16,u-7,v+14,u-19,v+7,u-22,v+1],k,K,down(K,A)*.45+down(top,K)*.55,side*.56*q,.56*q);
 }
 function plateTorso(){
 const spine=down(neck,belt);
 function orient(yaw,upper){
 let cos=Math.cos(yaw*rad),sin=Math.sin(yaw*rad),rear=sin<0,straight=Math.abs(sin)>.82;
 let view=straight?rear?7:6:rear?2:0,flip=cos<0?-1:1;
 let width=.475+.123*Math.abs(sin);
 if(upper){
 if(straight){
 const border=rear?[99,106,114,99,150,99,166,107,168,140,160,160,164,175,102,175,104,157,95,132]:[100,97,111,94,132,103,157,94,165,99,171,131,162,153,166,174,100,174,103,153,93,128];
 limb(view,border,[132,rear?99:94],[132,171],neck,belt,.57)
 }else limb(view,rear?guardBack:faceplate[m],[81,96],[81,171],neck,belt,width*flip);
 }else{
 if(straight)part(view,m>=2?[104,158,132,165,159,158,171,190,170,216,149,229,132,218,113,229,92,216,92,190]:[102,157,132,165,162,157,174,190,175,220,150,232,132,219,114,232,90,220,90,190],[132,171],belt,spine*.32,.54,.489);
 else part(view,rear&&m===2?[57,158,84,166,101,157,112,189,110,205,104,216,85,228,72,203,65,229,51,208,46,199]:rear?rearHems[m]:hems[m],[82,169],belt,spine*.4,width*flip,.49)
 }}
 part(2,[60,111,95,111,103,122,104,145,65,148,59,132],[81,130],neck,0,.41,.5);
 orient(a+f.chest,true);orient(a+f.hips,false)
 }
 function plateUpper([A,B],sign){
 const b=down(A,B);
 limb(1,[c[0]-16,117,c[0]+16,118,c[0]+15,150,e[0]+12,e[1]+3,e[0]-12,e[1]+4,c[0]-17,144],c,e,A,B,.56*sign);
 part(1,shell[m],c,off(A,0,1),b*(m===1||m===2?.34:.56),sign*.528,.52);
 part(1,elbow[m],e,B,b*.62,sign*.51,.51);
 }
 function plateFore([A,B,D],sign){
 const j=[197,198,199,198][m],handX=h[0]-15,handY=h[1];
 const wrist=mix(D,B,Math.min(.35,3.4/dist(B,D)));
 limb(5,[j-6,101,j+1,97,handX-5,handY-8,handX+6,handY-9,handX+6,handY+8,handX-4,handY+8,j,119,j-6,115],[j,108],[handX,handY],B,wrist,.598*sign);
 part(1,elbow[m],e,B,down(A,B)*.5,sign*.505,.505);
 }


 // Trouser cuffs and women's greaves have different spacing from the
 // men's plate. The two boots of the SE painting also sit at different depths.
 function leg(l,shadow=false){
  dim=shadow;
  if(control)return plateLeg(l);
  const {hip:top,knee:K,ankle:A,foot:F,n}=l;
  const front=face>=3,straight=face===0||face===4;
  const sign=straight?(n?-1:1)*(front?1:-1):side;
  const q=dim?.96:1,wide=woman?.57:.54,scale=wide*q;
  // Source knee, ankle and instep on the five turn bearings.
  const view=[7,2,1,0,6][face];
  const [u,v,x,y]=woman?[
   [111,272,109,337],[95,271,94,337],[78,270,69,335],[63,270,56,330],[110,270,107,331]
  ][face]:[
   [102,269,100,337],[96,269,94,337],[75,269,70,334],[55,267,46,328],[102,267,96,331]
  ][face];
  const knee=[u,v],ankle=[x,y],thighX=woman?110:106,t=woman?13:16;
  const cap=plate?14:12,kneeAngle=down(K,A)*.48+down(top,K)*.42;
  // Front thigh keeps articulated knees free of the hanging hand on the
  // side painting. Use the rear trouser seam when facing away.
  const thigh=straight?view:2,tx=straight?thighX:96,tk=straight?u:95,ty=woman?227:224;
  if(!long)limb(thigh,[tx-t,ty-7,tx+t,ty-7,tx+t,ty+12,tk+t,v-7,tk+9,v+5,tk-10,v+5,tk-t,v-5,tx-t,ty+13],
    [tx,ty],[tk,v],top,K,scale*sign,pants);
  if(straight){
   part(view,[x-13,y-9,x+10,y-9,x+14,y+6,x+14,365,x-27,365,x-27,y+13,x-16,y+4],ankle,A,0,sign*.55*q,front?.51:.52,pants)
  }else if(face===3){
   const cx=woman?101:103;
   part(0,[cx-12,294,cx+12,294,cx+23,310,cx+41,320,cx+41,345,cx-14,345,cx-14,304],
    [cx,305],A,-.026*side,side*.54*q,.5,pants)
  }else if(face===1){
   part(2,[x-12,325,x+12,325,x+18,335,x+45,339,x+45,365,x-17,365,x-17,337],
    ankle,A,-.112*side,side*.51*q,.48,pants)
  }else{
   part(1,[x-13,y-5,x+8,y-5,x+20,y+5,x+50,y+10,x+50,365,x-19,365,x-19,y+11],
    [x,358],off(F,-side*5,-2),0,side*.5*q,.47,pants)
  }
  const radius=woman?(plate?12:10.5):plate?16:14;
  limb(view,[u-radius,v-4,u+radius-1,v-5,u+radius,v+19,x+12,y-11,x+10,y+4,x+4,y+7,x-7,y+7,x-11,y+3,x-12,y-13,u-radius-1,v+23],
    knee,ankle,K,A,sign*scale,pants);
  if(!long)part(view,[u-radius,v-4,u-7,v-cap+3,u-3,v-cap+1,u+5,v-cap+1,u+radius,v-4,u+radius,v+4,u+6,v+cap-1,u-5,v+cap-1,u-radius,v+5],
    knee,K,kneeAngle,sign*scale,.56*q,pants)
 }


 function torso(){
  dim=false;
  if(control)return plateTorso();
  const spine=down(neck,belt),y0=woman?111:97,waist=long?(woman?{hood:171,robe:176,death:177}:{hood:168,robe:174,death:171})[type]:woman?180:169;
  function orient(yaw,chest){
   const sin=Math.sin(yaw*rad),rear=sin<0,flip=Math.cos(yaw*rad)<0?-1:1;
   const straight=Math.abs(sin)>.76;
   const view=straight?rear?7:6:rear?2:0,x=straight?132:rear?77:84;
   const sx=straight?1:flip,scale=(woman?.514:.463)+.121*Math.abs(sin);
   if(chest){
    const top=woman?rear?114:113:rear?102:97;
    const end=waist+(long?-3:4),base=long?waist-11:waist;
    const half=(woman?21:28)-(long?3:0),bust=woman?26:34;
    const left=x-bust+(straight?0:3),right=x+bust-(straight?0:2);
    const border=[x-half+2,top+8,x-10,top+2,x-5,top,x+7,top,x+13,top+2,x+half,top+7,
      right-1,y0+21,right-2,y0+33,x+half,waist-13,x+half+1,end,x-half-1,end,x-half,waist-12,left+2,y0+35,left,y0+22];
    if(rear&&!straight){
     const over=woman?16:22;
     const edge=woman?15:22;
     const clip=[x-over,top+10,x-9,top+2,x+6,top,x+14,top+5,x+over,y0+21,
      x+edge,waist-6,x+edge,end,x-edge+4,end,x-edge+5,waist-14,x-over,y0+32];
     limb(view,clip,[x,y0],[x,base],neck,belt,(scale+.143)*sx)
    }else limb(view,border,[x,y0],[x,base],neck,belt,scale*sx);
    return
   }
   if(long){skirt(rear,waist);return}
   const waistHalf=woman?22:28,hipHalf=woman?33:41,bottom=woman?plate?232:222:plate?226:222;
   const r=hipHalf-(straight?0:3),u=waistHalf,v=waist;
   const border=[x-u,v-9,x,v-4,x+u,v-9,x+r-5,v+13,x+r,bottom-14,x+r-3,bottom-8,
    x+12,bottom,x+4,bottom-1,x,bottom-(type==='studded'||type==='leather'?18:7),x-5,bottom,x-18,bottom-2,x-r,bottom-11,x-r+3,v+16];
   if(rear&&!straight){
    const cut=woman?24:32,slot=woman?17:23;
    part(2,[x-slot+3,v-8,x,v-4,x+slot,v-8,x+cut,v+14,x+cut,bottom-8,x+18,bottom-3,x,bottom-2,x-cut,bottom-12,x-cut+4,v+18],
     [x,v],belt,spine*.34,(woman?.60:.565)*sx,.51)
   }else part(view,border,[x,v],belt,spine*.34,(woman?.564:.517)*sx,.51)
  }
  // A paint sample from the nape of the selected unhelmeted identity
  // fills the socket from the jaw to the moving collar. It sits below
  // both the actual painted face and the shoulder seam.
  const A=mix(p.head,neck,.31),B=mix(neck,belt,.16);
  const w=woman?23:27;
  g.save();g.translate(A[0],A[1]);g.rotate(down(A,B));
  const len=dist(A,B);
  g.scale(woman?.195:.212,len/(woman?28:24));
  g.beginPath();g.moveTo(-w,0);g.lineTo(w,0);g.lineTo(w-2,13);g.lineTo(w+5,24);g.lineTo(w+5,29);
  g.lineTo(-w-5,29);g.lineTo(-w-5,24);g.lineTo(-w+2,13);g.closePath();g.clip();
  g.drawImage(neckTile,512+128-w-5,320+(woman?165:159),2*w+10,31,-w-5,0,2*w+10,31);
  g.restore();
  orient(a+f.chest,true);orient(a+f.hips,false)
 }
 function skirt(rear,y0){
  // One continuous garment fitted around both legs. The source width narrows
  // under the resting hands. The worn garment spreads across the knees and
  // hangs between the moving ankles. Keep the centre placket continuous.
  const [l,r]=p.legs;
  const knee=mix(l.knee,r.knee,.5),ank=mix(l.ankle,r.ankle,.5);
  const death=type==='death',hood=type==='hood';
  const end=death?(rear?336:333):woman?(rear?328:321):(rear?323:318);
  const top=mix(belt,neck,.092),hem=mix(knee,ank,death?.91:.7);
  const clothWidth=woman?(hood?42:46):hood?51:56;
  const o=woman?18:23,middle=woman?29:38;
  const start=y0-10,rows=end-start,depth=Math.max(28,hem[1]-top[1]);
  const kt=Math.max(.37,Math.min(.69,(knee[1]-top[1])/depth));
  const minWidth=woman?21:25;
  const span=Math.max(minWidth,Math.abs(r.knee[0]-l.knee[0])*.5+14);
  const spread=Math.max(minWidth+2,Math.abs(r.ankle[0]-l.ankle[0])*.5+8);
  const centre=t=>t<=kt?mix(top,knee,t/kt)[0]:mix(knee,hem,(t-kt)/(1-kt))[0];
  const half=t=>t<kt?o*.624+(span-o*.624)*Math.pow(t/kt,.97):span+(spread-span)*(t-kt)/(1-kt);
  const radius=t=>t<.27?o+(middle-o)*t/.27:t<.42?middle:middle+(clothWidth-middle)*(t-.42)/.58;
  const cuts=[0,.15,.29,.38,.47,.54,.61,.69,.77,1];
  // At inventory scale the filter touches several source rows per pixel.
  // Give those samples a continuous base of the same dyed weave, inset
  // from the final trim so the moving hem and its fringe stay intact.
  const transform=g.getTransform();
  if(Math.hypot(transform.a,transform.b)<1.55){
   let left=Infinity,right=-Infinity;
   g.save();g.beginPath();
   for(const side of [-1,1]){
    for(let k=0;k<cuts.length;k++){
     const t=cuts[side<0?k:cuts.length-1-k];
     const x=centre(t)+side*(half(t)-.8),y=top[1]+t*depth;
     left=Math.min(left,x);right=Math.max(right,x);
     g.lineTo(x,y+(t===1?-6:t===0?1:0))
    }
   }
   g.closePath();g.clip();
   g.drawImage(src,(rear?264:0)+112,640+198,40,93,left-1,top[1],right-left+2,depth);
   g.restore()
  }
  for(let j=1;j<cuts.length;j++){
   const t=cuts[j-1],s=cuts[j],u=radius(t),v=radius(s);
   const a=start+t*rows,b=start+s*rows,h=b-a;
   const x=centre(t),y=top[1]+depth*t,z=centre(s),w=top[1]+depth*s;
   const A=half(t),B=half(s);
   // Piecewise-affine triangles for the two sides. Their one-pixel
   // overlap is inside the cloth and prevents thin seams at small scales.
   for(let sign of [-1,1]){
    const U=132+sign*u,V=132+sign*v;
    const warp=(ox,oy,X,Y,scale,shear,poly)=>{
     g.save();g.translate(X,Y);g.transform(scale,0,shear,depth/rows,0,0);
     part(rear?7:6,poly,[ox,oy],[0,0],0,1);g.restore()
    };
    warp(132,a,x,y,A/u,(z-x)/h,[132-sign,a-1,U,a-1,U,a+1,132+sign,b+1,132-sign,b+1]);
    const edge=j===cuts.length-1?
     [V,b-12,132+sign*v*.73,b-6,132+sign*v*.47,b-2,132,b]:
     [V,b+1,132,b+1];
    warp(132,b,z,w,B/v,(z-x+sign*(u*B/v-A))/h,[U-sign,a-1,U,a-1,...edge,132-sign,b-1])
   }
  }
 }


 const shoulder=[woman?75:74,woman?130:120],joint=[woman?76:73,woman?175:171];
 const rolled=type==='tunic'||type==='work';
 const broad=long||type==='chain'||type==='leather'||type==='studded';
 function upper(arm,sign,shadow=false){
  dim=shadow;
  if(control)return plateUpper(arm,sign);
  const [A,B]=arm,b=down(A,B);
  const [x,y]=shoulder,[u,v]=joint;
  const r=woman?10:14,w=woman?9:12;
  limb(1,[x-r+2,y-4,x+r-2,y-4,x+r,y+12,u+w,v-11,u+w-3,v+2,u-w+3,v+2,u-w,v-10,x-r,y+12],
   shoulder,joint,A,B,(woman?.624:.54)*sign);
  let outline;
  if(plate){
   outline=[
   [57,126,61,118,69,113,79,113,87,117,93,124,95,133,91,142,82,146,68,145,59,141,56,134],
   [55,146,55,127,61,116,71,112,81,114,91,124,94,138,85,134,74,132,63,136],
   [57,145,59,127,66,117,78,107,91,122,98,135,87,132,76,133,67,138],
   [58,140,59,126,64,118,72,115,82,115,91,121,94,137,84,134,71,134,62,137]
   ][m]
  }else{
   const h=woman?12:15,z=woman?13:16,cap=broad?h+2:h;
   outline=[x-cap,y+1,x-h+2,y-7,x-6,y-z+2,x,y-z,x+6,y-z+2,x+h-2,y-7,x+cap,y+1,x+cap-2,y+11,x+5,y+14,x-6,y+13,x-cap+2,y+10]
  }
  part(1,outline,shoulder,off(A,0,1),b*(plate?.45:.54),sign*(woman?.57:.535),woman?.56:.53);
  hinge(B,sign,b)
 }
 function hinge(B,sign,b,corrected=false){
  // The original tunic cuff includes a pale band on the underside.
  // Restored forearms meet the outer sleeve, above that band.
  const sample=corrected&&type==='tunic'?[joint[0],joint[1]-(woman?19:18)]:joint;
  const [x,y]=sample,r=woman?10:14;
  const outline=plate?[
   [64,171,68,165,77,163,86,168,90,176,85,183,76,187,66,183,63,179],
   [58,180,66,162,89,176,69,192],
   [59,182,64,159,88,177,67,193],
   [62,168,68,165,76,168,83,167,89,179,70,185,62,180]
  ][m]:[x-r,y-3,x-r+3,y-7,x-4,y-10,x+4,y-10,x+r-3,y-7,x+r,y-3,x+r,y+3,x+r-3,y+7,x+4,y+10,x-4,y+9,x-r+3,y+6,x-r,y+3];
  part(1,outline,sample,B,b*.56,sign*(woman?.62:.53),woman?.57:.53)
 }
 function fore(arm,sign,shadow=false,corrected=false){
  dim=shadow;
  if(control)return plateFore(arm,sign);
  const [A,B,D]=arm;
  const [x,y]=hands[sex][type],j=x-(woman?35:42),v=y-(woman?1:0);
  const u=x-(woman?11:14),r=woman?8:10,end=woman?5:7;
  const wrist=mix(D,B,Math.min(.35,3.1/Math.max(.01,dist(B,D))));
  limb(5,[j-6,v-r+4,j+1,v-r,u-6,y-end-1,u,y-end,u+2,y-end+2,u+2,y+end-2,u,y+end,u-6,y+end+1,j+1,v+r,j-6,v+r-2],
    [j,v],[u,y],B,wrist,(woman?.681:.596)*sign);
  hinge(B,sign,down(A,B),corrected)
 }
 // The small cut provides the sleeve and bracer. Preserve the painted
 // fingers from the matching larger doll on view 8, with a separate fist
 // and cupped palm. Wrist axis and grip axis can turn independently.
 function glove([A,B,D],sword,shadow=false,dir=null,gesture={}){
  dim=shadow;
  const {pose='loose',side:hand='r'}=gesture||{};
  const corrigan=handId==='dojo-5',b=angle(B,D);
  const [x,y]=hands[sex][corrigan?'plate':handId],h=[x,y];
  const bare=!plates[handId]&&!['chain','leather','studded'].includes(handId);
  const cuff=woman?.625:.59;
  // Corrigan's gauntlets have their own 627 × 1254 item paintings.
  // Lay the articulated vambrace along the forearm before the knuckles.
  const size=woman?.136:.128;
  if(corrigan){
   const base=woman?[144,541]:[132,526],axis=woman?[166,466]:[122,437];
   const cuffEdge=woman?
    [133,467,145,461,159,459,174,463,193,474,182,496,171,521,111,517,123,489]:
    [92,442,109,435,126,435,144,439,158,445,163,486,159,508,97,510,90,477];
   part(9,cuffEdge,base,D,b-angle(axis,base),size,size*(.42+.58*sat(dist(B,D)/17)),mitt);
   if(sword&&pose!=='release'){
    const border=woman?
     [98,545,111,511,123,501,144,495,168,498,185,512,195,530,179,585,108,591]:
     [75,535,89,492,101,483,124,478,149,478,170,487,183,506,179,577,84,581];
    part(9,border,base,D,dir??b,size,size,mitt);return
   }
  }else part(5,[x-14,y-6,x-6,y-7,x-3,y-4,x-3,y+5,x-8,y+7,x-14,y+5],h,D,b,cuff,cuff,mitt);
  if(sword&&pose!=='release'){
   const scale=woman?.241:.225;
   const f=bare?
    (woman?[11,26,17,19,23,14,32,11,42,11,50,15,58,23,50,57,30,63,12,55]:
      [9,24,17,16,24,12,36,9,48,9,58,15,63,24,56,48,50,66,9,66]):
    (woman?[10,38,14,29,20,21,26,17,36,14,44,14,53,18,59,25,52,57,45,68,18,66,8,53]:
      [13,34,17,24,23,17,30,13,40,11,53,11,63,19,67,25,61,45,57,60,46,67,15,66]);
   part(8,f,[woman?36:37,bare?35:39],D,dir??b,scale,scale,mitt);
   return
  }
  const fl=face===4?hand==='r'?1:-1:face===0?hand==='r'?-1:1:-side;
  const profile=face!==0&&face!==4;
  const target=pose==='receive'?off(D,0,-.55):pose==='loose'?D:off(D,profile?side*2.35:0,0);
  const shape=bare?[90,32,106,32,110,32,116,25,122,21,130,17,141,15,162,8,162,51,141,66,106,65,90,51]:
   [89,32,106,32,110,28,115,22,122,19,131,17,139,16,163,4,163,51,141,66,106,66,89,51];
  const scale=woman?.23:.228;
  const slope=pose==='present'?-.54:pose==='release'?-.4:pose==='offer'||pose==='receive'?-.12:0;
  const spin=pose==='loose'?b+.15*fl:face===0||face===4?0:slope*side;
  const flip=pose==='loose'?-1:fl;
  if(corrigan){
   const down=woman?[477,532]:[498,515],edge=woman?
    [407,534,436,526,458,509,484,500,539,481,541,548,500,585,418,579]:
    [425,519,458,503,482,486,507,477,568,455,575,525,527,566,431,574];
   part(9,edge,down,target,spin,flip*size,size,mitt);return
  }
  part(8,shape,[124,37],target,spin,flip*scale,scale,mitt)
 }
 return {leg,torso,upper,fore,glove,head}
}
return {init,load,options,make,sheets(look){return sets.get(lookup({...defaultLook,...look}))}}
})();
;
// Brasswake • local attack study, actor-space motion library.
// Coordinates in centimetres, angles in degrees, clocks in milliseconds.
// A move owns its geometry. The camera, body fit, shield and wardrobe are independent.
const Choreography=(()=>{
'use strict';
const rad=Math.PI/180;
const sin=a=>Math.sin(a*rad), cos=a=>Math.cos(a*rad);
const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const scale=(a,k)=>a.map(x=>x*k), sub=(a,b)=>add(a,b,-1);
const size=a=>Math.hypot(...a), unit=a=>scale(a,1/(size(a)||1));
const mix=(a,b,k)=>add(a,sub(b,a),k);
const dir=(yaw,pitch=0)=>[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
const reject=(v,n)=>add(v,n,-dot(v,n));
const perpendicular=(v,n)=>unit(reject(v,n));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const UP=[0,1,0],DOWN=[0,-1,0];
// Clock arrays include the end of the last hold. Power commits more time to
// preparation and recovery. Contact is still crossed on short intervals.
const strike='High guard|Settle|Chamber|Load|Windup|Hip turn|Drive|Turn|Extend|Contact|Carry|Finish|Recover|Return';
const point='Point guard|Settle|Chamber|Load|Gather|Push off|Step|Drive|Extend|Contact|Hold|Withdraw|Recover|Return';
const strikeTimes=[0,78,145,206,264,315,351,381,408,435,481,563,660,753,850];
const heavyTimes=[0,92,188,276,363,432,476,512,543,576,636,736,858,969,1050];
const thrustTimes=[0,65,134,188,240,286,316,344,373,404,460,540,642,728,812];
const magicTimes=[0,104,207,303,404,510,601,680,746,810,892,978,1065,1143,1211];
const bowTimes=[0,105,209,313,413,537,652,745,839,863,883,904,1001,1093,1161];
const castPhases='Carry|Gather|Raise|Breathe|Focus|Lift|Channel|Direct|Aim|Invoke|Sustain|Ease|Lower|Return';
const punchPhases='Guard|Settle|Shift|Chamber|Load|Turn|Drive|Extend|Contact|Check|Withdraw|Reset|Recover|Guard';
const clips={};
function define(id,times,labels,impact=9,release=null,duration=times[14],extra=.135){
 const phases=labels.split('|');
 function clock(power){
  const end=Math.round(duration*(1+(power?extra:0)));
  const values=times.slice(0,14).map((t,i)=>{
   if(!power)return Math.round(t*duration/times[14]);
   const load=times[impact-3],finish=times[Math.min(12,impact+2)];
   const advance=t<load?.6*t/load:t<=finish?.6:.6+.4*(t-finish)/(times[14]-finish);
   return Math.round(duration*t/times[14]+(end-duration)*advance);
  });
  return {times:values,duration:end,phases:phases.slice(),impact,release};
 }
 clips[id]=[clock(false),clock(true)];
}
define('backhand',strikeTimes,'High guard|Settle|Cross|Load|Chamber|Hip turn|Drive|Uncoil|Extend|Contact|Carry|Check|Recover|Return');
define('lunge',thrustTimes,point);
define('stab',[0,46,91,127,166,205,230,252,274,295,331,404,487,552,620],point);
define('cleave',heavyTimes,strike);
define('heavySweep',heavyTimes,'Ready|Open|Turn|Windup|Coil|Hip turn|Drive|Sweep|Reach|Contact|Carry|Finish|Recover|Return',9,null,1138);
define('halfThrust',thrustTimes,point,9,null,945);
define('spear',thrustTimes,point,9,null,773);
define('polecut',strikeTimes,'Ready|Lift|Turn|Load|Coil|Set feet|Drive|Sweep|Reach|Contact|Carry|Finish|Recover|Return',9,null,946);
define('channel',magicTimes,castPhases);
define('wand',strikeTimes,'Ready|Lift|Trace|Circle|Gather|Windup|Drive|Flick|Direct|Cast|Sustain|Ease|Recover|Return',9,null,1067);
define('book',magicTimes,'Cradle|Raise|Part|Open|Read|Study|Gather|Lift|Present|Invoke|Sustain|Ease|Fold|Lower',9,null,1464,.09);
define('orb',magicTimes,castPhases,9,null,1233);
define('spell',[0,121,247,385,542,660,745,812,853,899,1045,1160,1281,1390,1490],
 'Ready|Inhale|Open|Gather|Rise|Suspend|Circle|Turn|Direct|Release|Hold|Exhale|Lower|Return');
const bowPhases='Nocked|Lift|Raise|Set|Draw|Draw|Anchor|Aim|Hold|Loose|Flight|Follow|Lower|Reset';
define('bow',bowTimes,bowPhases,9,9);
define('longDraw',bowTimes,bowPhases,9,9,1387);
define('crossbow',[0,121,255,384,505,636,745,876,989,1027,1044,1063,1185,1303,1396],
 'Ready|Gather|Lift|Shoulder|Brace|Sight|Set|Aim|Hold|Fire|Flight|Follow|Lower|Reset',9,9,1396,.07);
define('throw',[0,63,131,194,249,300,341,376,405,430,462,501,586,668,738],
 'Ready|Lift|Turn|Chamber|Load|Plant|Uncoil|Drive|Extend|Release|Flight|Carry|Recover|Reset',9,9);
define('jab',[0,31,62,89,114,133,153,173,192,214,245,282,338,390,442],punchPhases,8);
define('cross',[0,43,85,128,167,198,222,246,270,301,359,420,490,544,606],punchPhases,8);
define('block',[0,78,146,210,278,335,398,451,503,544,630,754,870,981,1066],
 'Guard|Gather|Raise|Turn|Set|Plant|Brace|Meet|Impact|Absorb|Hold|Push|Recover|Return',8);
define('fish',[0,128,245,375,521,645,733,806,888,969,1026,1100,1250,1410,1550],
 'Ready|Lift|Raise|Draw|Backcast|Load|Pause|Turn|Drive|Release|Follow|Line out|Land|Settle',12,9,1550,.12);
define('hoe',[0,69,145,226,298,353,413,455,491,524,598,708,793,848,903],
 'Carry|Gather|Lift|Raise|Load|Turn|Drive|Lower|Reach|Soil|Pull|Clear|Lift|Return');
define('offer',magicTimes,'Carry|Settle|Turn|Lower|Bend|Reach|Offer|Extend|Wait|Present|Wait|Withdraw|Rise|Return',9,null,1366,.06);
function clock(look){
 const id=look.action==='bow'&&look.item==='w26'?'longDraw':look.action;
 if(!Object.hasOwn(clips,id))throw Error('Unknown motion '+id);
 return clips[id][look.power?1:0];
}

// Sphere intersection for an elbow or knee. The bend guide is independent of
// the camera so a true side change never comes from a reflected drawing.
function joint(a,b,pole,u=31,v=30.5){
 const span=sub(b,a),d=size(span),n=unit(span);
 const along=(d*d+u*u-v*v)/(2*d);
 const height=Math.sqrt(Math.max(0,u*u-along*along));
 return add(add(a,n,along),perpendicular(pole,n),height);
}
// Fit a rigid tool in the intersection of both arms' reachable volumes.
// Use the closest point on one sphere when possible. Otherwise project to
// their common circle, so neither hand can slide along a haft.
function limit(p,c,r){
 const v=sub(p,c);
 return size(v)>r?add(c,unit(v),r):p;
}
function pair(p,A,B,r=60.5){
 const a=limit(p,A,r);
 if(size(sub(a,B))<=r)return a;
 const b=limit(p,B,r);
 if(size(sub(b,A))<=r)return b;
 return joint(A,B,sub(p,A),r,r);
}
const span={w2:-19,w4:-24,w6:-22,w7:46,halberd:46,w8:46,w9:36,w10:36,w11:36,w12:36,
 'farm-hoe':38,'off-book':30,w27:38,rod:-30};
const drive=[0,0,0,0,0,.09,.30,.6,.86,1,.98,.84,.38,.08];
const wind=[0,.17,.53,.85,1,.86,.59,.34,.12,0,0,0,0,0];
const finish=[0,0,0,0,0,0,0,0,0,.09,.64,1,.44,.11];
const advance=[0,0,0,0,.08,.43,.82,1,1,1,1,.89,.42,.08];
const lift=[0,0,0,0,1.5,4.8,2.9,0,0,0,0,1.9,3.9,1.6];
// Side leading, base chest turn, coil, extra turn on extension and finish,
// step length, weight transfer, lowering, forward lean. Positive turn brings
// the left shoulder toward the target.
const stance={
 backhand:[1,-27,-36,63,22,14,16,9,8],
 lunge:[1,-37,22,-26,-4,34,31,15,13],
 stab:[1,-25,30,-25,-5,26,24,13,14],
 cleave:[1,-16,33,-12,-6,20,19,12,10],
 heavySweep:[1,-15,61,-20,-12,16,16,11,8],
 halfThrust:[1,-22,20,-7,0,25,23,12,12],
 spear:[-1,25,28,-8,0,26,23,13,13],
 polecut:[-1,21,46,-15,-18,15,17,12,9],
 channel:[-1,20,9,-14,0,7,8,5,7],
 wand:[1,-27,28,-20,0,12,14,8,8],
 book:[-1,6,4,-6,0,0,4,2,2],
 orb:[-1,20,-10,17,0,6,7,4,4],
 spell:[1,-17,56,-33,-8,14,12,9,7],
 bow:[-1,27,32,3,0,0,1,1,0],
 crossbow:[-1,26,8,1,0,0,3,3,2],
 throw:[-1,12,55,-56,-10,19,20,11,16],
 jab:[1,-29,8,-22,0,9,12,5,7],
 cross:[1,-29,-13,69,5,11,15,7,10],
 block:[-1,22,-7,23,-6,10,9,10,6],
 fish:[1,-11,29,-10,0,8,10,6,7],
 hoe:[-1,14,16,-11,0,10,15,9,15],
 offer:[-1,8,-6,23,0,9,15,12,12]
};
function body(look,i){
 const id=look.action,power=!!look.power;
 const [lead,turn,coil,twist,wrap,step,shift,drop,lean]=stance[id];
 const w=power?1:.76;
 const punch=id==='jab'||id==='cross',archer=id==='bow'||id==='crossbow',cast=id==='fish';
 const still=archer||id==='book'||id==='orb'||id==='offer'||id==='channel';
 const beat=punch?Math.min(13,i+(i>=5&&i<=9?1:0)):i;
 let t=wind[beat],d=drive[beat],end=finish[beat],plant=advance[i];
 if(punch)d=[0,0,0,0,.04,.22,.49,.8,1,.89,.61,.33,.16,.05][i];
 if(still){
  t=[0,.11,.28,.52,.76,.94,1,1,1,.98,.93,.81,.45,.12][i];
  d=[0,.03,.12,.24,.44,.62,.76,.89,.96,1,.98,.8,.39,.1][i];
 }
 if(id==='spell'){
  t=[0,.13,.39,.76,1,.96,.73,.44,.16,.02,0,0,0,0][i];
  d=[0,.01,.04,.06,.06,.08,.21,.47,.83,1,.98,.75,.35,.06][i];
 }
 if(id==='lunge'&&i>=11){
  plant=[.87,.51,.14][i-11];
  d=[.81,.45,.13][i-11];
 }
 if(cast)t=[0,.08,.21,.46,.8,.96,1,.77,.33,0,0,0,0,0][i];
 if(id==='block')d=[0,.05,.18,.36,.62,.82,.94,1,.98,.55,.62,.73,.34,.04][i];
 const u=archer?1:w;
 const hips=-lead*19+(turn+lead*19)*.42+u*(.55*coil*t+twist*.62*d+wrap*.42*end);
 const chest=turn+u*(coil*t+twist*d+wrap*end);
 const load=t*(id==='spell'?-2.3:still?1:cast?2:power?5:2);
 const root=[lead*(5*d-3*t),85-load-drop*d*w,shift*w*d-(still?1:power?6:3)*t];
 const forward=6+lean*d*w-(archer?1:3)*t;
 const mid=add(root,[-1,Math.sqrt(2500-forward*forward),forward]);
 const slope=turn===6?0:lead*(t*1.2-d*1.5);
 const f={root,belt:mix(root,mid,.245),mid,head:add(mid,[1,23,4+2*d]),chest,hips,
  tilt:2*t-3*d,feet:[],tool:null};
 for(const side of [1,-1]){
  const front=side===lead;
  const origin=front?30:-19;
  const foot=[side*21,front&&step?lift[i]*w*Math.min(step/12,1):0,origin+(front?step*plant*w:0)];
  f.feet.push(foot);
  const hip=add(root,dir(90+hips),side*10.5);
  const ankle=add(foot,[0,10+(front?0:2*d),-5.7]);
  const knee=joint(hip,ankle,[side*(front?.18:.32),0,1],43,43);
  const shoulder=add(add(mid,dir(90+chest),side*19),[0,-3+slope*side,0]);
  f[side===1?'r':'l']={hip,knee,shoulder};
 }
 return {f,t,d,end,w};
}

// Each row is the hand position measured from the moving sternum, then
// weapon yaw and elevation. Elevations over 90 degrees keep the hands
// moving up and over the crown without a discontinuous yaw change.
const paths={
 backhand:[
 [25,-1,46,-15,61],[15,-7,46,-36,50],[-2,-11,44,-67,31],
 [-17,-13,40,-95,18],[-25,-15,36,-109,12],[-26,-13,38,-104,15],
 [-23,-11,46,-82,16],[-17,-9,54,-54,16],[-8,-8,61,-28,11],
 [11,-8,64,10,1],[35,-10,49,46,-2],[50,-15,26,77,8],
 [42,-14,34,57,30],[31,-6,42,16,50]],
 lunge:[
 [18,-13,55,-9,18],[20,-15,52,-10,17],[23,-16,47,-13,17],
 [26,-17,40,-14,15],[28,-15,35,-14,11],[26,-11,38,-12,9],
 [22,-7,47,-13,6],[17,-4,58,-13,3],[12,-3,69,-13,0],
 [9,-4,78,-13,-3],[9,-5,77,-13,-4],[14,-10,64,-12,4],
 [17,-14,53,-10,12],[18,-14,52,-10,16]],
 stab:[
 [22,-5,34,-24,51],[24,-8,33,-22,42],[27,-13,29,-17,28],
 [30,-22,24,-15,12],[30,-27,18,-14,7],[29,-28,21,-14,4],
 [27,-26,30,-14,3],[24,-20,43,-14,5],[21,-15,60,-15,8],
 [18,-11,74,-17,10],[18,-13,69,-18,9],[19,-21,46,-17,10],
 [23,-19,30,-19,23],[23,-10,31,-23,43]],
 cleave:[
 [12,-7,49,-8,49],[16,-10,47,0,53],[21,1,43,8,74],
 [21,23,32,6,109],[16,42,20,3,142],[13,46,22,2,151],
 [11,46,32,-3,139],[9,41,43,-6,112],[6,29,54,-9,70],
 [4,9,59,-14,9],[1,-13,56,-15,-15],[-5,-28,46,-15,-31],
 [0,-25,43,-16,-12],[9,-15,46,-12,26]],
 heavySweep:[
 [12,-7,49,-8,49],[20,-11,44,14,41],[31,-11,36,45,29],
 [38,-9,26,76,21],[41,-7,19,103,15],[43,-6,21,110,12],
 [43,-5,32,92,9],[37,-5,42,69,5],[26,-6,51,42,2],
 [12,-8,57,12,-6],[-6,-13,54,-26,-9],[-23,-20,42,-59,-12],
 [-18,-22,39,-49,2],[6,-15,45,-16,28]],
 halfThrust:[
 [11,-12,51,-9,29],[13,-13,49,-9,27],[15,-16,46,-9,24],
 [15,-19,41,-11,18],[16,-20,37,-12,12],[15,-19,38,-11,9],
 [13,-16,44,-12,7],[10,-11,51,-12,4],[7,-8,57,-13,1],
 [5,-5,63,-14,-3],[5,-6,62,-14,-4],[8,-12,54,-12,5],
 [12,-16,47,-11,17],[12,-14,48,-10,25]],
 spear:[
 [26,-28,7,-24,25],[27,-29,4,-26,21],[28,-30,1,-28,16],
 [29,-31,-5,-31,12],[29,-30,-11,-32,9],[28,-28,-11,-31,7],
 [27,-24,-5,-29,6],[26,-20,5,-26,5],[25,-14,15,-23,3],
 [24,-10,24,-20,1],[24,-11,23,-20,1],[25,-19,13,-22,6],
 [26,-25,6,-24,14],[26,-27,6,-24,21]],
 polecut:[
 [26,-28,7,-24,25],[27,-27,5,-20,32],[28,-23,0,-11,45],
 [26,-18,-1,0,57],[24,-12,-2,9,69],[25,-11,-1,12,72],
 [26,-11,2,10,64],[28,-13,7,3,48],[32,-16,11,-8,25],
 [28,-17,17,-20,4],[25,-18,22,-37,-9],[19,-20,27,-63,-17],
 [21,-23,20,-48,-2],[25,-26,11,-28,18]],
 channel:[
 [21,-35,18,-12,64],[21,-33,21,-11,65],[20,-29,24,-9,68],
 [18,-24,26,-8,72],[17,-20,27,-7,76],[16,-16,29,-8,78],
 [15,-13,31,-10,75],[14,-11,34,-15,68],[13,-10,37,-19,56],
 [12,-11,40,-22,39],[11,-13,39,-23,36],[12,-19,35,-20,43],
 [15,-27,27,-17,54],[19,-33,21,-14,62]],
 wand:[
 [23,-9,43,-13,43],[25,-5,43,4,52],[24,2,42,29,64],
 [19,9,37,6,86],[14,14,33,-62,74],[15,16,35,-79,61],
 [19,15,41,-42,54],[19,10,51,-8,37],[16,4,62,2,18],
 [12,-1,71,-7,-1],[10,-4,68,-12,-8],[11,-11,56,-18,-13],
 [16,-15,45,-19,9],[21,-12,43,-14,35]],
 book:[
 [15,-33,27,-90,0],[15,-31,28,-90,0],[15,-27,30,-90,0],
 [15,-22,32,-90,0],[15,-18,33,-90,0],[15,-16,34,-90,0],
 [15,-14,35,-90,0],[15,-12,38,-90,0],[15,-11,41,-90,0],
 [15,-10,45,-90,0],[15,-11,44,-90,0],[15,-16,38,-90,0],
 [15,-24,31,-90,0],[15,-31,27,-90,0]],
 orb:[
 [-23,-26,31,0,90],[-23,-23,33,0,90],[-22,-18,35,0,90],
 [-20,-12,37,0,90],[-18,-6,38,0,90],[-17,-1,39,0,90],
 [-16,4,41,0,90],[-15,8,45,0,90],[-14,10,49,0,90],
 [-14,9,55,0,90],[-15,6,54,0,90],[-17,-3,47,0,90],
 [-21,-15,37,0,90],[-23,-23,32,0,90]],
 crossbow:[
 [15,-23,13,-11,13],[15,-21,14,-11,12],[15,-16,14,-10,10],
 [15,-11,13,-9,7],[15,-7,12,-8,5],[15,-4,11,-7,4],
 [15,-2,10,-6,3],[15,0,9,-5,2],[15,1,9,-5,1],
 [15,1,9,-5,1],[15,2,7,-5,3],[15,1,8,-5,2],
 [15,-9,11,-8,9],[15,-19,13,-10,12]],
 throw:[
 [24,-5,38,-14,48],[28,1,36,-9,58],[33,11,28,-5,79],
 [34,17,10,2,102],[32,19,-11,1,121],[31,20,-14,1,125],
 [29,24,-5,-1,111],[26,25,13,-2,95],[20,21,38,-4,78],
 [13,11,58,-5,49],[3,-4,64,-4,10],[-10,-23,48,-9,-22],
 [5,-27,34,-10,9],[19,-14,35,-13,35]],
 fish:[
 [15,-19,49,-10,30],[16,-12,46,-6,42],[17,2,42,-3,62],
 [18,18,36,0,91],[19,35,27,2,121],[19,43,21,3,143],
 [19,44,21,3,144],[18,41,30,1,124],[15,31,43,-1,86],
 [11,11,56,-3,40],[9,0,58,-4,20],[9,-7,57,-5,9],
 [12,-13,54,-7,16],[14,-18,50,-9,25]],
 hoe:[
 [24,-30,14,-29,19],[24,-28,14,-27,25],[23,-24,16,-25,34],
 [21,-20,18,-22,42],[20,-15,20,-21,49],[21,-14,21,-21,47],
 [22,-13,22,-20,32],[23,-15,23,-19,6],[24,-20,24,-18,-25],
 [24,-30,24,-18,-49],[24,-34,17,-18,-48],[24,-33,11,-21,-29],
 [24,-32,11,-25,-5],[24,-31,13,-28,12]],
 offer:[
 [30,-32,11,8,83],[30,-32,11,8,83],[30,-31,12,8,83],
 [30,-30,13,8,83],[30,-28,13,8,83],[30,-26,12,8,83],
 [30,-24,11,8,83],[30,-23,10,8,83],[30,-22,9,8,83],
 [30,-22,8,8,83],[30,-22,8,8,83],[30,-24,9,8,83],
 [30,-28,11,8,83],[30,-31,11,8,83]]
};

// Coiling the bow arm draws against the front shoulder, with the string
// ending at the corner of the jaw. Canted bow and arrow axes stay square.
function bow(f,i,long,power){
 const brace=long?18:14;
 const pose=[
 [-10,-19,43,-15,20,0,17],[-8,-15,46,-14,16,3,14],[-5,-6,51,-13,11,10,12],
 [0,3,56,-11,7,19,10],[3,8,61,-9,4,29,8],[6,11,65,-7,2,41,6],
 [7,13,67,-5,1,48,5],[7,13,68,-5,0,49,5],[7,13,68,-5,0,49,5],
 [7,13,68,-5,0,49,5],[7,13,68,-5,0,49,5],[7,12,67,-5,1,49,6],
 [0,-1,59,-11,10,31,12],[-8,-16,46,-15,18,3,16]
 ][i];
 const [x,y,z,yaw,pitch,pull,cant]=pose;
 const axis=dir(yaw,pitch+90),edge=dir(yaw,pitch);
 const stick=add(scale(axis,cos(cant)),dir(yaw+90),sin(cant));
 const length=brace+pull*(long?1:.946)*(power?1:.945);
 // The arrow shelf is a hand above the bow grip. Keep the cheek anchor
 // while solving both arms around the same rigid nock-to-grip vector.
 const rest=scale(stick,6.8),diff=sub(scale(edge,length),rest);
 const left=pair(sub(add(f.mid,[x,y,z]),rest),f.l.shoulder,add(f.r.shoulder,diff));
 const right=i<=9?sub(left,diff):add(f.mid,[
  [15,14,long?-2:5],[18,12,long?-2:3],[18,1,9],[1,-16,23]
 ][i-10]);
 return {left,right,tool:{origin:left,axis:stick,edge,draw:i<9?right:add(add(left,rest),edge,-brace)}};
}
function weapon(f,look,i,w,t,d,end){
 const id=look.action,item=look.item;
 const row=paths[id][i];
 let [x,y,z,yaw,pitch]=row;
 let open=0,flex=0;
 const support=span[item]??null;
 // Trim the fast version's preparation. Keep the attack reaching forward.
 if(!look.power){
  if(id==='backhand'){yaw+=t*12-end*10;x+=t*4-end*4}
  if(id==='cleave'||id==='fish'){pitch-=9*t;y-=4*t}
  if(id==='heavySweep'){yaw-=11*t-7*end;x-=3*t}
  if(id==='polecut')pitch-=7*t;
  if(id==='lunge'||id==='stab')z-=4*d;
 }
 if(id==='backhand'&&item==='w14'){x*=.9;z-=5;pitch+=t*5}
 if(id==='backhand'&&item==='rapier'){yaw+=t*8;pitch-=4}
 if(id==='cleave'&&item==='w2')pitch+=end*3;
 if(id==='book'){
  open=[0,.06,.34,.68,.93,1,1,1,1,1,1,.87,.5,.11][i];
  f.tilt=[6,9,12,14,15,15,12,9,5,2,3,7,10,8][i];
 }
 if(id==='fish')flex=[0,3,8,12,17,9,-4,-10,-25,-31,-12,8,-3,0][i]*(look.power?1:.78);
 if(id==='offer')f.tilt=3+8*d;
 if(id==='hoe'){
  f.tilt=4+9*d;
  if(i===9||i===10){
   // Fit the blade to the soil under both grip constraints. The left
   // elbow's reach changes the effective height of the right grip.
   const target=add(f.mid,[x,y,z]);
   let low=-84,high=-34;
   for(let k=0;k<18;k++){
    pitch=(low+high)*.5;
    const anchor=add(f.l.shoulder,dir(yaw,pitch),-support);
    const origin=pair(target,f.r.shoulder,anchor);
    const height=origin[1]+110*sin(pitch)-12*cos(pitch);
    if(height>.25)high=pitch;else low=pitch;
   }
  }
 }
 const axis=dir(yaw,pitch);
 let edge=dir(yaw,pitch-90);
 if(id==='backhand'||id==='heavySweep'){
  const sense=id==='backhand'?1:-1;
  const sweep=dir(yaw+sense*90);
  edge=unit(mix(edge,sweep,.77+.18*d));
 }
 if(id==='polecut')edge=unit(mix(edge,dir(yaw-90),.34+.28*d));
 if(id==='crossbow')edge=dir(yaw,pitch+90);
 if(id==='book')edge=dir(0,[75,70,62,54,48,47,50,59,72,84,83,63,55,68][i]);
 if(id==='orb')edge=dir(0,0);
 if(id==='throw'&&i>=9)edge=dir(yaw,pitch-90);
 const target=add(f.mid,[x,y,z]);
 let origin=limit(target,id==='orb'?f.l.shoulder:f.r.shoulder,60.5);
 if(support!==null)origin=pair(target,f.r.shoulder,add(f.l.shoulder,axis,-support));
 const left=id==='orb'?origin:support!==null?add(origin,axis,support):null;
 return {left,right:id==='orb'?null:origin,tool:{origin,axis,edge,support,open,flex}};
}
// The guard stays on the jaw during a punch. Right is lead. A cross
// comes from the opposite shoulder and sends the rear hip through.
function fists(f,id,i,w,t,d){
 const left=id==='cross';
 const guardL=[-16,11,23],guardR=[18,8,28];
 if(id==='block')return {left:add(f.mid,[-12,-7+10*d,34+21*d]),right:add(f.mid,[16,-12+6*d,24-2*d])};
 const shift=left?-1:1;
 const path=[
 [18,8,28],[18,9,27],[19,9,26],[19,10,24],[19,10,23],[17,10,30],
 [14,10,46],[11,10,65],[9,9,78],[10,9,75],[12,8,56],[17,8,37],[18,8,29],[18,8,28]
 ][i];
 const hand=add(f.mid,[shift*path[0],path[1],path[2]-(1-w)*9*d]);
 if(left){hand[1]+=3*(1-d);hand[2]-=5*(1-d)}
 const guard=add(f.mid,left?guardR:guardL);
 guard[1]+=d*(left?6:3);
 guard[2]-=d*(left?7:3);
 return {right:left?guard:hand,left:left?hand:guard};
}
// Bare-handed cast. Breathe up into a wide frame, draw the palms across
// the body and keep the lower hand open through the held release.
function spell(f,i,w,t,d){
 const [x,y,z,l,h,k]=[
  [24,-25,25,-23,-29,17],[32,-22,24,-31,-24,20],
  [38,-12,23,-39,-14,25],[35,4,25,-35,-7,36],
  [36,25,17,-24,-6,44],[26,36,21,-15,-7,46],
  [14,39,28,-8,-9,47],[7,32,42,-9,-13,45],
  [7,23,62,-14,-18,43],[11,20,74,-20,-21,41],
  [12,19,73,-21,-21,40],[15,8,60,-24,-24,35],
  [21,-11,42,-25,-28,25],[24,-22,30,-23,-29,19]
 ][i];
 f.tilt=2-8*t-7*d;
 return {right:add(f.mid,[x,y-(1-w)*22*t,z-(1-w)*22*d]),
  left:add(f.mid,[l,h,k-(1-w)*10*t])};
}
function otherHand(f,id,side,i,t,d,end){
 const near=side==='r'?1:-1;
 if(id==='offer')return add(f.mid,[-18+9*d,-31+15*d,23+42*d]);
 if(id==='orb')return add(f.mid,[22-17*t,-19+18*t-7*d,23+5*d]);
 if(id==='wand')return add(f.mid,[-23+6*t,-21+12*t,19+16*t-d*4]);
 if(id==='backhand')return add(f.mid,[-24-10*t,-28+4*t,14-13*t+10*d]);
 if(id==='lunge'){
  const reach=30+26*d+3*t,az=-20-124*d;
  return add(f.l.shoulder,[reach*sin(az),-12+6*d,reach*cos(az)]);
 }
 if(id==='throw'){
  const reach=15+27*t+16*d,az=-6-128*d;
  return add(f.l.shoulder,[reach*sin(az),-16+16*t,reach*cos(az)]);
 }
 return add(f.mid,[near*(21+9*d),-23+10*t,17+17*t-17*d]);
}
function arm(f,hand,side,id,i,t,d){
 const limb=f[side],s=side==='r'?1:-1;
 const a=limb.shoulder,b=limit(hand,a,60.5);
 let pole=[s*.91,-1,-.27];
 const height=clamp((b[1]-a[1]+3)/35,0,1);
 if(id==='bow'&&side==='r'){
  const draw=[0,.05,.16,.29,.45,.66,.85,1,1,1,.92,.76,.39,.16][i];
  pole=mix([1,-.84,-.41],[.84,.38,-1.21],draw);
 }else if(id==='bow')pole=[-.95,-.68,-.22];
 else if(id==='crossbow')pole=side==='r'?[1,-.77,-.44]:[-.55,-1,-.17];
 else if(id==='throw'&&side==='r')pole=mix([.93,-.9,-.14],[1,.07,.47],t);
 else if(id==='jab'||id==='cross')pole=[s*.45,-1,.16];
 else if(id==='stab'&&side==='r')pole=[.38,-1,-.93];
 else if((id==='lunge'||id==='throw')&&side==='l')pole=[-.37,-1,-.22];
 else if(id==='hoe'&&side==='r')pole=[1.85,-1.4,-.37];
 else if(id==='spear'&&side==='r')pole=[1,-.3,.32];
 else if(id==='polecut')pole=side==='r'?
  mix([1,-.4,.45],[1,-1.5,-.13],[.31,.22,.13,.07,.04,.04,.04,.09,.18,.33,.61,1,.76,.49][i]):[-1,-1.8,.47];
 else if(id==='heavySweep'&&side==='r')pole=mix([1,-.95,-.37],[1,-.2,.7],[0,0,0,0,0,0,0,0,0,.11,.28,.61,.78,.3][i]);
 else if(id==='spear'||id==='hoe'||id==='channel')
  pole=side==='r'?[.95,-.7,-1.12]:[-.65,-1,-.08];
 else if(id==='halfThrust'&&side==='r')pole=[.99,-1,-.37];
 else if((id==='heavySweep'||id==='halfThrust'||id==='fish')&&side==='l')pole=[-1,-1,.6];
 else pole=mix(pole,[s*1.21,-.38,.76],height);
 limb.fist=b;
 limb.elbow=joint(a,b,pole);
}
// The missile inherits the release heading, independent of the hand's
// follow-through. Retain the final point in hidden frames for exports.
function flight(look,i,pose){
 const id=look.action,clk=clock(look),start=clk.release;
 const tool=pose.tool;
 if(!tool||start===null||i<start||id==='fish')return;
 const launch=i===start?tool:sample(look,start).tool;
 const dt=(clk.times[Math.min(i,start+2)]-clk.times[start])/1000;
 const bowShot=id==='bow',knife=id==='throw';
 const spin=knife?49-dt*910:0;
 const forward=knife?dir(-7,4):bowShot?launch.edge:launch.axis;
 const nock=knife?add(launch.origin,launch.axis,4):
  bowShot?launch.draw:add(add(launch.origin,launch.axis,40),launch.edge,5);
 const speed=knife?1630:bowShot?(look.item==='w26'?3480:3010):3970;
 const velocity=scale(forward,(look.power?1:.91)*speed);
 tool.flight=add(add(nock,velocity,dt),DOWN,490*dt*dt);
 tool.flightAxis=unit(add(velocity,DOWN,980*dt));
 tool.gone=i>start+2;
 if(knife){
  tool.origin=tool.flight;
  tool.axis=dir(-7,spin);tool.edge=dir(-7,spin-90);
 }
}
function sample(look,i){
 const {f,w,t,d,end}=body(look,i);
 const id=look.action;
 const hands=id==='spell'?spell(f,i,w,t,d):
  id==='jab'||id==='cross'||id==='block'?fists(f,id,i,w,t,d):
  id==='bow'?bow(f,i,look.item==='w26',look.power):weapon(f,look,i,w,t,d,end);
 if(hands.tool)f.tool={support:null,draw:null,flight:null,flightAxis:null,open:0,flex:0,gone:false,...hands.tool};
 arm(f,hands.right||otherHand(f,id,'r',i,t,d,end),'r',id,i,t,d);
 arm(f,hands.left||otherHand(f,id,'l',i,t,d,end),'l',id,i,t,d);
 return f;
}
function pose(look,i){
 if(!Number.isInteger(i)||i<0||i>=14)throw RangeError('Frame must be 0 through 13');
 const f=sample(look,i);
 flight(look,i,f);
 return f;
}
return {clock,pose};
})();



;
// Accepted descending cut, short cut, sweep and thrust are the original
// 14 painted beats with the corrected foot plant and the same camera.
const LegacyPoses=(()=>{
'use strict';
const names=['descent','short','sweep','thrust'],rad=Math.PI/180;
const phases=[
 'High guard|Settle|Lift|Windup|Backswing|Hip turn|Drive|Drive|Extension|Contact|Follow-through|Finish|Recovery|Return',
 'High guard|Settle|Chamber|Draw back|Load|Hip turn|Drive|Turn|Extension|Contact|Cut through|Check|Recovery|Return',
 'High guard|Open|Draw back|Coil|Windup|Hip turn|Sweep|Sweep|Reach|Contact|Cut through|Finish|Recovery|Return',
 'High guard|Settle|Lower point|Coil|Load|Step|Drive|Drive|Extension|Contact|Hold|Withdraw|Recovery|Return'
].map(s=>s.split('|'));
function accent(i,f,G,H,R,B,L,M,feet){
 const coil=[0,.28,.75,1,1,.56,.22,0,0,0,0,0,0,0][i];
 const drive=[0,0,0,0,0,.12,.4,.74,.94,1,.98,.9,.36,0][i];
 const finish=[0,0,0,0,0,0,0,0,0,.17,.68,1,.38,0][i];
 const plant=[0,0,0,0,.31,.8,1,1,1,1,1,1,.5,0][i];
 const twist=coil*11-drive*6-finish*7;
 const delta=[drive*1.8,-3*coil-7*drive-2*finish,plant*4+drive*4-coil*6];
 const add=(v,x,y,z)=>[v[0]+x,v[1]+y,v[2]+z],move=(v,s)=>add(v,delta[0],delta[1]+s*(-3*finish+2*coil),delta[2]+s*(5*drive-4*coil));
 const turn=(q,p,t)=>{
 const x=q[0]-p[0],z=q[2]-p[2],c=Math.cos(t*rad),s=Math.sin(t*rad);
 return [p[0]+x*c+z*s,q[1],p[2]+z*c-x*s]
 };
 const torso=q=>move(turn(q,f.mid,twist),1);
 // Carry the hand through contact before wrapping to the opposite hip.
 const wrist=add(move(G,1),5*coil-6*finish-5*drive,7*coil-1*drive+6*finish,-14*coil+4*drive-10*finish);
 const elbow=add(torso(B),2*coil+2*finish,6*coil-2*drive,-6*coil+6*drive);
 const blade=[0,4,8,14,19,11,5,1,-4,-6,-2,-1,1,0][i]*rad;
 const pitch=([x,y,z])=>[x,y*Math.cos(blade)+z*Math.sin(blade),z*Math.cos(blade)-y*Math.sin(blade)];
 const spin=v=>turn(pitch(v),[0,0,0],-[0,0,0,0,0,0,2,6,14,21,10,4,-16,0][i]);
 const vec=spin(f.tip.map((v,j)=>v-f.grip[j]));
 const updated={...f,chest:f.chest+twist,hips:f.hips+twist*.67,root:move(f.root,0),belt:move(f.belt,.15),grip:wrist,tip:add(wrist,...vec),edge:spin(f.edge)};
 for(const [n,side] of ['r','l'].entries()){
 const foot=feet[n],leg=f[side];
 const hip=move(turn(leg.hip,f.root,.67*twist),0);
 const knee=add(leg.knee,n?-2*drive:drive,-2*coil-(n?5:3)*drive,n?4*drive:11*plant);
 updated[side]={...leg,hip,knee,shoulder:torso(leg.shoulder)};
 if(!n){foot[2]+=12*plant;foot[1]+=[0,0,0,1,4,2,0,0,0,0,0,0,1,0][i]}
 }
 return [updated,wrist,move(H,1),torso(R),elbow,add(torso(L),-2*drive,-2*drive+15*finish,-14*drive),add(torso(M),0,-1*drive+6*finish,-7*drive)]
}

function clock(look){
 const n=names.indexOf(look.action),ms=Moves.pick(n,look.power);
 return {times:ms.slice(0,14),duration:ms[14],phases:phases[n].slice(),impact:9,release:null}
}
function pose(look,i){
 const attack=names.indexOf(look.action),power=look.power;
 let f=CutPaint.frames[i],fit=CutPaint.fit[i];
 // Match the revised side painting at the shared anchors in local space.
 const lift=(x,[z,y])=>[x,(.22495*x-y)/.97437,z];
 const guard=i<2||i===13;
 let grip=lift(f.grip[0],fit.grip),head=lift(f.head[0],fit.head);
 let shoulder=guard?lift(f.r.shoulder[0],i===0?[10,-128]:i===1?[8,-128]:[12,-125]):f.r.shoulder;
 let joint=guard?lift(i===0?34:36,i===0?[26,-106]:i===1?[22,-99]:[25,-99]):f.r.elbow;
 let leftHand=guard?lift(i===13?-29:-18,i===13?[11,-100]:[17.8,-92.4]):f.l.fist;
 let leftElbow=guard?lift(-33,i===13?[-13,-111]:[1,-98]):f.l.elbow;
 const [z,y]=CutPlate.sole(i,{}),feet=[[17.78,(4-y)/.97437,z],[-15.56,0,-19]];
 if(attack&&i)[f,grip,head,shoulder,joint,leftHand,leftElbow]=Moves.version(i,attack,power,feet);
 else if(power)[f,grip,head,shoulder,joint,leftHand,leftElbow]=accent(i,f,grip,head,shoulder,joint,leftHand,leftElbow,feet);

 const load=power&&!attack?[0,.55,1.7,3,3.4,1.8,.6,0,0,0,0,0,0,0][i]:0;
 const settle=v=>[v[0],v[1]-load,v[2]];
 const {add,unit,normal}=Kite;
 const axis=unit(add(f.tip,f.grip,-1)),edge=normal(axis,f.edge);
 const tool={origin:grip,axis,edge,support:null,draw:null,flight:null,open:0,flex:0,gone:false};
 const body={root:settle(f.root),belt:settle(f.belt),mid:f.mid.slice(),head,chest:f.chest,hips:f.hips,feet,tilt:fit.tilt,tool};
 for(const [n,s] of ['r','l'].entries()){
  const leg=f[s],x=n?-21:21;feet[n][0]=x;
  const push=n?[0,0,0,0,0,.2,.52,.8,1,1,1,.85,.25,0][i]:0;
  const target=guard&&(!attack||i===0)?lift(leg.knee[0],n?[i===13?1:0,-46]:[i===1?29:30,-47]):leg.knee;
  const knee=[x+.48*(target[0]-(n?-21:17)),target[1]+push*3.6,target[2]];
  body[s]={hip:settle(leg.hip),knee,shoulder:n?leg.shoulder:shoulder,elbow:n?leftElbow:joint,fist:n?leftHand:grip};
 }
 return body
}
return {names,clock,pose};
})();


;
// Skill routing sits above the shared pose banks. No combat rules, damage
// logic, magic effects or equipment restrictions are introduced by this study.
const Accents=(()=>{
'use strict';
const {add,mul,dot,unit,normal}=Kite;
const sub=(a,b)=>add(a,b,-1),mix=(a,b,t)=>add(a,sub(b,a),t);
const rad=Math.PI/180;
const up=(a,pitch=0,yaw=0)=>{
 const c=Math.cos(pitch*rad),s=Math.sin(pitch*rad),u=Math.cos(yaw*rad),v=Math.sin(yaw*rad);
 const [x,y,z]=a,Z=c*z-s*y;
 return [u*x+v*Z,c*y+s*z,u*Z-v*x]
};
const skills=new Map(FolioData.skills.map(s=>[s.id,s]));
const isHeavy=item=>['w2','w4','w6'].includes(item);
const discipline=key=>FolioData.items[key]?.variant?.discipline;
const owners={swords:'w1',fencing:'rapier',archery:'w26',magery:'w10'};
const keyOf=id=>id.split('.')[1];
// One-hand and two-hand routes, followed by the preparation, strike,
// contact hold and recovery time multipliers. Angles are in degrees.
const score={};
function mark(key,pattern,heavy,timing,note,shape={}){
 score[key]={pattern,heavy,timing,note,...shape}
}
const plain=[1,1,1,1];
mark('swords','descent','cleave',plain,'Use the equipped weapon’s ordinary stroke.');
mark('fencing','thrust','spear',plain,'Present the point, then recover the guard.');
mark('archery','bow','bow',plain,'Loose on the first clean sightline.');
mark('magery','channel','channel',plain,'Gather and release with the selected focus.');
mark('cross-cut','sweep','heavySweep',[1.18,.89,1,1.08],'Turn through a rising diagonal and carry the edge across.',{rise:19,turn:-6});
mark('guard-break','short','cleave',[1.22,.84,1.36,.94],'Meet the guard with the strong part of the weapon.',{rise:-9,reach:-7});
mark('hamstring','sweep','heavySweep',[1.1,1.04,.86,1.13],'Drop the hips and sweep below the knee.',{low:true});
mark('pommel-strike','thrust','halfThrust',[.83,.76,.69,.9],'Reverse the grip line and lead with the butt of the hilt.',{butt:true});
mark('iron-guard','short','cleave',[.73,.74,3.5,1.1],'Settle behind a raised guard and hold the opening.',{parry:1});
mark('long-cut','descent','cleave',[1.16,.96,.95,1.12],'Take a longer step and let the shoulder follow.',{step:10,rise:5});
mark('armor-shear','short','cleave',[1.13,.85,.88,1.08],'Keep the line tight, cutting in at a steep angle.',{rise:-14,turn:7});
mark('rending-cut','sweep','heavySweep',[1.06,.92,1.15,1.24],'Set the edge and pull it back through the finish.',{draw:16,rise:-8});
mark('final-stroke','descent','cleave',[1.4,.84,1.34,1.65],'Commit to the downswing, then take a full recovery.',{step:4,commit:5});
mark('kingsfall','descent','cleave',[1.52,.75,1.6,1.33],'Lift high, drop the weight and drive through the opening.',{step:6,commit:8,rise:-6});
mark('stop-thrust','thrust','spear',[.57,.71,1.16,.86],'Intercept quickly from a compact stance.',{stop:true});
mark('drawn-point','backhand','spear',[.93,1.05,.92,1.25],'Catch with the tip and draw away across the body.',{draw:13,turn:13});
mark('bind','thrust','spear',[1,1.12,2.26,.89],'Turn the opposing blade aside, then hold the bind.',{turn:-18,reach:-8,rise:11});
mark('riposte','thrust','spear',[.72,.74,3.2,.91],'Wait in a compact outside parry for the counter.',{parry:2});
mark('passata','lunge','spear',[1.04,.88,.86,1.21],'Step past the leading foot and drive a long point.',{step:9,rise:-6});
mark('disengage','thrust','spear',[1.15,1.12,.84,.87],'Circle under the guard and return on the other side.',{circle:true});
mark('needle-point','thrust','spear',[1.32,.76,1.18,1.07],'Raise the sightline and stay on the narrow target.',{rise:9,reach:2});
mark('beat-and-thrust','thrust','spear',[.79,1.08,.92,1.04],'Beat across the opening before driving the point.',{beat:true});
mark('redouble','lunge','spear',[1,1,1,1],'Retract a short distance between two thrusts.',{repeat:true});
mark('mirror-riposte','thrust','spear',[1,.82,3.67,1.21],'Lift into a high inside parry and wait for the return.',{parry:3});
mark('backstab','stab','spear',[1,1,1,1],'Crouch into two close thrusts from concealment.',{repeat:true,ambush:true});
// Pitch of the sightline, then the hold and recovery profile. The arrow
// follows the same transformation as the bow, including its braced string.
for(const [id,pitch,timing,note] of [
 ['true-shot',2,[1.14,1.37,1,1.1],'Steady the draw just above level.'],
 ['pinning-shot',-9,[.98,1.16,1,1.06],'Drop the sightline toward the lower body.'],
 ['bodkin',-.7,[1.15,1.06,1,.95],'Hold a flat line through the release.'],
 ['broadhead',-3.5,[1.07,.9,1,1.21],'Set a low chest line with a long follow-through.'],
 ['knee-shot',-16,[.78,1,1,1.01],'Tip the drawn bow down toward the knee.'],
 ['split-fletch',5,[1.19,1.22,1,1.17],'Aim high, then settle before the loose.'],
 ['full-draw',0,[1.39,1.91,1,1.27],'Hold at maximum draw before release.'],
 ['far-shot',12,[1.1,1.55,1,1.08],'Lift the line for a distant arc.'],
 ['siege-shot',4,[1.37,1.28,1,1.51],'Brace the shoulders through a heavy release.'],
 ['gale-shot',16,[1.03,1.12,1,1.33],'Raise the shot high and stay in the follow-through.']
])mark(id,'bow','bow',timing,note,{aim:pitch});
for(const [id,dy,dz,yaw,timing,note] of [
 ['frost-dart',-5,4,-6,[.81,.79,.9,.88],'Release quickly along a narrow line.'],
 ['healing',6,-17,0,[1.23,1.26,2.2,1.3],'Draw the focus inward to the heart.'],
 ['ward',15,-7,-5,[1.05,1.2,2.54,1.1],'Raise and hold a protective screen.'],
 ['sunlance',14,4,4,[1.16,.87,1.35,1.19],'Lift the focus into a long, direct line.'],
 ['fireball',3,7,-7,[1.48,.83,1.05,1.27],'Gather, turn and cast forward with weight.'],
 ['force-wave',-7,12,1,[1.02,.71,1.32,1.16],'Drive both palms or the focus away.'],
 ['mana-siphon',2,-10,-12,[1.07,1.27,1.8,1.37],'Extend and draw power back in.'],
 ['crystal-shard',2,4,13,[1.13,.87,1.15,.94],'Flick outward on a diagonal.'],
 ['rewrite',9,-3,-18,[1.12,1.29,1.07,1.2],'Trace a lateral arc through the release.'],
 ['unwrite',-9,4,22,[1.48,1.22,1.75,1.46],'Reverse the arc and hold the final turn.']
])mark(id,'channel','channel',timing,note,{spell:[dy,dz,yaw]});
const get=id=>{
 const o=score[keyOf(id)];
 if(!o||!skills.has(id))throw Error('Unknown skill '+id);
 return o
};
function primary(id){
 if(id==='fencing.backstab')return 'w14';
 if(id==='magery.healing')return 'off-orb';
 if(id==='magery.rewrite'||id==='magery.unwrite')return 'off-book';
 if(id==='magery.force-wave')return 'none';
 if(id==='magery.frost-dart')return 'w13';
 if(id==='archery.siege-shot')return 'w27';
 if(id==='swords.kingsfall')return 'w2';
 if(id==='swords.guard-break')return 'w5';
 return owners[skills.get(id).discipline]
}
function items(id){
 const family=skills.get(id).discipline;
 const a=FolioData.variants.filter(v=>v.discipline===family).map(v=>v.key);
 if(family==='magery')a.push('off-book','off-orb','none');
 return a
}
function list(item){return FolioData.skills.filter(x=>items(x.id).includes(item))}
function action(id,item=primary(id)){
 if(!items(id).includes(item))throw Error('No preview route for '+item+' and '+id);
 const config=get(id),d=skills.get(id).discipline;
 if(d==='magery')return ({none:'spell','off-book':'book','off-orb':'orb',w13:'wand'})[item]||'channel';
 if(d==='archery')return item==='w27'?'crossbow':'bow';
 if(d==='fencing'){
  if(item==='w7'||item==='halberd')return 'spear';
  if(item==='w16')return 'stab';
  if(item==='w14')return config.pattern==='backhand'?'backhand':'stab';
  if(item==='w15')return id==='basic.fencing'?'descent':config.pattern==='backhand'?'backhand':'thrust';
  if(config.pattern==='stab')return 'lunge';
  return config.pattern
 }
 if(isHeavy(item))return config.heavy==='halfThrust'&&item!=='w2'?'cleave':config.heavy;
 return config.pattern==='thrust'&&['w3','w5'].includes(item)?'short':config.pattern
}
function frame(look,i){
 const o=get(look.technique);
 if(o.parry)return [0,1,1,1,1,1,1,1,1,1,1,1,1,0][i];
 if(o.repeat)return [0,2,6,7,8,9,9,9,9,9,10,11,12,13][i];
 if(o.butt)return [0,1,1,1,1,1,1,1,1,1,1,1,1,0][i];
 if(o.spell&&(look.technique==='magery.healing'||look.technique==='magery.ward'))
  return [0,1,2,3,4,5,6,7,7,7,7,['channel','wand'].includes(look.action)?7:11,12,13][i];
 return i
}
function clock(look,base){
 const o=get(look.technique),key=keyOf(look.technique);
 let {times,duration,impact,release,phases}=base;
 const cuts=[...times,duration],at=[0],markers=[impact];
 for(let i=0;i<14;i++){
  const k=i<5?0:i<impact?1:i===impact?2:3;
  const fixed=release!==null&&i>=release&&i<release+2;
  at.push(at.at(-1)+Math.max(1,Math.round((cuts[i+1]-cuts[i])*(fixed?1:o.timing[k]))))
 }
 times=at.slice(0,14);duration=at[14];phases=phases.slice();
 if(o.repeat){
  times=[0,66,128,183,227,259,331,411,453,489,530,594,702,807].map(x=>Math.round(x*(look.power?1.07:1)));
  duration=look.power?962:900;impact=9;markers.unshift(5);
  phases='Guard|Gather|Load|First drive|Reach|First point|Retract|Renew|Extend|Second point|Hold|Withdraw|Recover|Return'.split('|')
 }
 if(o.parry||key==='healing'||key==='ward'){
  release=null;
  phases='Ready|Settle|Gather|Lift|Open|Turn|Present|Set|Brace|Hold|Hold|Release|Recover|Return'.split('|');
  if(key==='healing')phases[9]='Mend';
  if(key==='ward')phases[9]='Ward'
 }
 if(o.butt){phases[4]='Turn hilt';phases[9]='Pommel'}
 if(o.circle){phases[5]='Under';phases[6]='Circle';phases[7]='Clear'}
 if(o.beat){phases[5]='Beat';markers.unshift(5)}
 return {duration,times,phases,impact,release,markers}
}
const wind=[0,.1,.5,.84,1,.81,.44,.15,.03,0,0,0,0,0];
const attack=[0,0,0,0,0,.09,.25,.58,.88,1,.95,.72,.27,.04];
const turn=[0,.1,.25,.56,.84,1,1,1,1,1,.92,.71,.29,.04];
const reset=[0,0,0,0,0,0,0,0,0,.11,.7,1,.41,.08];
function apply(look,f,i){
 const o=get(look.technique),key=keyOf(look.technique),t=f.tool;
 if(look.technique.startsWith('basic.'))return;
 f.ability=key;
 const drive=attack[i],load=wind[i],present=turn[i],end=reset[i],k=look.power?1:.82;
 const pair=Number.isFinite(t?.support);
 const shift=(s,v)=>{f[s].fist=add(f[s].fist,v);f[s].elbow=add(f[s].elbow,v,.47)};
 function forward(n,s=1){
  const body=[0,-Math.abs(n)*.08,n];
  for(const id of ['belt','root','head','mid'])f[id]=add(f[id],body);
  for(const side of ['r','l']){
   const limb=f[side];
   for(const id of ['hip','knee','shoulder','elbow','fist'])limb[id]=add(limb[id],body,id==='knee'?.65:1);
  }
  const lead=f.feet[0][2]>f.feet[1][2]?0:1;
  f.feet[lead]=add(f.feet[lead],[0,0,n*s])
 }
 function aim(axis,edge,factor=1){
  t.axis=unit(mix(t.axis,axis,factor));t.edge=normal(t.axis,mix(t.edge,edge,factor))
 }
 function orient(pitch,yaw){
  t.axis=up(t.axis,pitch,yaw);t.edge=up(t.edge,pitch,yaw)
 }
 function sync(){
  if(!t)return;
  t.origin=(look.action==='orb'||look.action==='bow'?f.l:f.r).fist;
  if(pair)f.l.fist=add(t.origin,t.axis,t.support)
 }
 if(Number.isFinite(o.aim)){
  const a=o.aim*[0,.1,.28,.43,.65,.76,.87,.96,1,1,1,1,.53,.08][i];
  const pivot=look.action==='bow'?
    add(add(t.origin,t.axis,6.8),t.edge,-(look.item==='w25'?(look.power?60.35:57.81):(look.power?67:64.3))):
    add(t.origin,t.axis,-9);
  const rotate=v=>add(pivot,up(sub(v,pivot),a));
  for(const side of ['l','r'])for(const joint of ['elbow','fist'])f[side][joint]=rotate(f[side][joint]);
  if(t.flight){t.flight=rotate(t.flight);t.flightAxis=up(t.flightAxis,a)}
  if(t.draw)t.draw=rotate(t.draw);
  orient(a,0);
  f.tilt-=a*.42;
  sync();return
 }
 if(o.spell){
  const staff=look.action==='channel',book=look.action==='book',free=look.action==='spell';
  const [dy,dz,yaw]=o.spell;
  const hold=key==='ward'||key==='healing';
  const follow=hold?present:drive;
  const w=staff?.65:book?.6:1,arc=key==='rewrite'||key==='unwrite';
  const spiral=arc?Math.sin(i*.72-3.7)*present*(look.action==='wand'?.55:1):0;
  const push=[yaw*.45*follow+spiral*12,dy*follow+spiral*5,dz*follow];
  if(key==='mana-siphon')push[2]=9*drive-24*end;
  if(free&&hold){
    f.r.fist=mix(f.r.fist,add(f.mid,key==='ward'?[13,13,44]:[7,1,24]),present);
    f.l.fist=mix(f.l.fist,add(f.mid,key==='ward'?[-16,10,43]:[-6,-6,24]),present)
  }else{
   if(look.action==='orb'&&push[2]<0)shift('r',[push[0]*.68,push[1]*.57,push[2]*.33]);
   else shift('r',mul(push,w));
   if(free||look.action==='orb')shift('l',mul(push,free?.78:.94));
   if(t&&!book&&look.action!=='orb')orient((dy*.54+4*spiral)*follow,yaw*.63*follow+spiral*8);
   if(book)orient(dy*.28*follow,yaw*.38*follow);
   if(staff&&arc)f.l.elbow=add(f.l.elbow,[-6,-4,4],present);
  }
  if(hold)f.tilt+=(key==='healing'?7:-3)*present;
  sync();return
 }
 if(o.parry){
  const high=o.parry===3,outside=o.parry===2;
  const p=[0,.12,.31,.49,.61,.76,.91,.97,1,1,.94,.68,.29,0][i];
  const staff=look.action==='spear';
  const location=staff?[19,-23,26]:outside?[23,-4,41]:high?[15,3,47]:[10,-2,42];
  const heading=staff?[-.74,.55,.39]:outside?[.28,.9,.33]:high?[-.64,.76,.13]:[-.47,.74,.48];
  aim(unit(heading),[.36,-.54,.95],p);
  f.r.fist=mix(f.r.fist,add(f.mid,location),p);
  f.r.elbow=mix(f.r.elbow,add(f.mid,[31,-24,15]),p);
  if(!pair)f.l.fist=mix(f.l.fist,add(f.mid,[-12,-5,33]),p);
  if(pair)f.r.elbow=add(f.r.elbow,[9,-4,2],p);
  f.brace=p;
  f.tilt+=3*p;
  sync();return
 }
 if(o.butt){
  // The pommel leads the hand. Pass over the weapon shoulder rather
  // than in front of the face, and tuck the elbow underneath it.
  const a=[0,.14,.48,.75,.89,.95,1,1,1,1,.93,.71,.28,.03][i];
  const lean=(drive-.28*load)*k;
  for(const key of ['mid','head','belt','root'])f[key]=add(f[key],[0,-3.8,key==='mid'||key==='head'?13:7],lean);
  for(const side of ['r','l']){
   const limb=f[side];
   limb.hip=add(limb.hip,[0,-4,7],lean);limb.knee=add(limb.knee,[0,-1,3],lean);
   limb.shoulder=add(limb.shoulder,[side==='r'?-3:3,-3,side==='r'?20:6],lean);
   limb.elbow=add(limb.elbow,[0,-3,11],lean);
   limb.fist=add(limb.fist,[0,-3,9],lean)
  }
  f.chest-=18*lean;f.hips-=9*lean;
  const origin=pair?[16,-4,34+drive*17]:[32-load*4,-9+drive*6,24+drive*43-load*10];
  f.r.fist=mix(f.r.fist,add(f.mid,origin),a);
  f.r.elbow=mix(f.r.elbow,add(f.mid,[32,-27+drive*7,4+drive*25]),a);
  const axis=unit(pair?[.25-.13*drive,.95-.11*drive,-.23-(['w4','w6'].includes(look.item)?.15:.32)*drive]:[.48-.1*drive,.97-.21*drive,-.39-.44*drive]);
  aim(axis,[.28,.71,.76],a);sync();return
 }
 if(o.repeat){
  const amount=[0,0,.2,.52,.84,1,.66,.41,.74,1,.93,.65,.32,0][i];
  const first=i<=6,angle=first?6:-5;
  const recoil=[0,0,0,0,0,0,.68,1,.42,0,0,0,0,0][i];
  const fwd=(first?-5:1)*amount-recoil*(look.item==='w7'||look.item==='halberd'?12:21);
  f.r.elbow=add(f.r.elbow,[9,-6,-17],recoil);
  f.l.elbow=add(f.l.elbow,[-4,-4,-5],recoil);
  // The front foot stays down through the second beat.
  const move=[0,-1.6*recoil,-3*recoil];
  for(const id of ['root','belt','mid','head'])f[id]=add(f[id],move);
  for(const part of [f.r,f.l])for(const j of ['hip','shoulder','fist','elbow'])part[j]=add(part[j],move);
  if(o.ambush){
   const drop=[0,-7*present,4*amount];
   for(const key of ['root','belt','mid','head'])f[key]=add(f[key],drop);
   for(const side of ['l','r']){
    for(const id of ['hip','shoulder','elbow','fist'])f[side][id]=add(f[side][id],drop);
    f[side].knee=add(f[side].knee,drop,.38)
   }
   f.tilt+=3*present
  }
  orient((angle-(o.ambush?6:0))*amount+4*recoil,-angle*amount);
  shift('r',[0,angle*.68*amount,fwd]);
  sync();return
 }
 if(o.low){
  const flex=drive*.83+end*.15;
  for(const key of ['root','belt','mid','head'])f[key]=add(f[key],[0,-9*flex,4*flex]);
  for(const side of ['l','r']){
   const limb=f[side];
   for(const key of ['hip','shoulder','elbow','fist'])limb[key]=add(limb[key],[0,-9*flex,4*flex]);
   limb.knee=add(limb.knee,[0,-4,5],flex)
  }
  shift('r',[0,-19*flex,-4*flex]);f.tilt+=7*drive;
  const len=Armory.metrics(look.item).front;
  const target=Math.max(-.71,(36-f.r.fist[1])/len);
  const a=unit([t.axis[0],0,t.axis[2]]),flat=Math.sqrt(1-target*target);
  const axis=add(mul(a,flat),[0,target,0]);
  aim(axis,normal(axis,t.edge),drive*.95)
 }
 if(o.step){
  const advance=look.action==='descent'?[0,0,0,0,.39,.88,1,1,1,1,1,1,.55,0]:[0,0,0,0,.08,.43,.82,1,1,1,1,.88,.43,.08];
  forward(o.step*k*advance[i]);
 }
 if(o.stop)forward(-6*drive,0);
 if(o.rise||o.turn){
  const factor=drive*(1-.82*end);
  orient((o.rise||0)*factor,(o.turn||0)*factor*(look.action==='spear'?.35:1));
  shift('r',[(o.turn||0)*.27*factor,(o.rise||0)*.47*factor,0])
 }
 if(o.reach)shift('r',[0,0,o.reach*drive]);
 if(o.draw)shift('r',[5*end,-4*end,-end*o.draw*.67]);
 if(o.commit){
  const n=o.commit*k;
  shift('r',[0,n*(load-.78*drive+.17*end),-n*.47*load]);
  f.tilt+=n*.5*drive
 }
 if(o.circle||o.beat){
  const yaw=(o.beat?[0,0,7,16,11,-16,-9,0,3,0,0,0,0,0]:[0,0,3,9,15,18,3,-16,-11,-3,0,0,0,0])[i];
  const pitch=(o.beat?[0,0,3,8,4,0,-7,-2,0,0,0,0,0,0]:[0,0,0,0,-4,-12,-17,-13,-5,0,0,0,0,0])[i];
  const scale=look.action==='spear'?.42:1;
  orient(pitch*scale,yaw*scale);
  shift('r',[yaw*.38*scale,pitch*.42*scale,-Math.abs(yaw)*.18*scale]);
  if(o.beat&&look.action==='spear')f.l.elbow=add(f.l.elbow,[15,-9,19],[0,0,0,.1,.35,1,.72,.25,0,0,0,0,0,0][i])
 }
 sync()
}
for(const skill of FolioData.skills)for(const item of items(skill.id)){
 const id=action(skill.id,item);
 if(!FolioData.actions[id]?.items.includes(item))throw Error('Missing route '+[skill.id,item,id].join(' / '))
}
return {skills,primary,items,list,action,frame,clock,apply,description:id=>get(id).note};
})();

;
// Positions in cm in one actor-space frame, facing +Z. Project ONLY at the end.
// Length-preserving retargeting keeps two hands on one real-size object on both builds.
const BladeRig=(()=>{
'use strict';
const {add,mul,unit,cross,dot,normal}=Kite,rad=Math.PI/180;
const sub=(a,b)=>add(a,b,-1),mid=(a,b)=>mul(add(a,b),.5),length=v=>Math.hypot(...v);
const dirs=['N','NE','E','SE','S','SW','W','NW'];
const names=['North','Northeast','East','Southeast','South','Southwest','West','Northwest'];
const sexRatio=s=>s==='w'?167/178:1;
const variant=look=>FolioData.items[look.item]?.variant;
const offMode=look=>look.action==='block'?'held':(!variant(look)||!look.off||look.off==='none')?'none':FolioData.items[look.item].stow?'back':'held';
const isShield=id=>id?.startsWith('shield-');
const legacy=look=>LegacyPoses.names.includes(look.action);
function clock(look){
 const base=(legacy(look)?LegacyPoses:Choreography).clock(look);
 if(look.technique&&typeof Accents!=='undefined')return Accents.clock(look,base);
 return base
}
function camera(d,elev=13){
 const a=(d-2)*45*rad,c=Math.cos(a),s=Math.sin(a),sin=Math.sin(elev*rad),cos=Math.cos(elev*rad);
 const rot=([x,y,z])=>[c*x+s*z,y,c*z-s*x];
 function point(v){const [x,y,z]=rot(v);return [z,sin*x-cos*y,cos*x+sin*y]}
 return {rot,point}
}
function cap(a,center,range){
 const v=sub(a,center),len=length(v);
 return len>range?add(center,v,range/len):a
}
function fitPair(guess,a,b,limit){
 let pos=guess;
 // Split the reach error across shoulders instead of sliding either hand.
 for(let k=0;k<12;k++){
  const p=cap(cap(pos,a,limit),b,limit);
  if(length(sub(pos,p))<.00001)return p;
  pos=p
 }
 return pos
}
function elbow(limb,u,v,side){
 const {shoulder:a,fist:b,elbow:q}=limb;
 const d=length(sub(b,a)),axis=unit(sub(b,a));
 const x=(d*d+u*u-v*v)/(2*d);
 const projected=add(sub(q,a),axis,-dot(sub(q,a),axis));
 const pole=length(projected)>.001?unit(projected):normal(axis,[side*.8,-1,-.21]);
 return add(add(a,axis,x),pole,Math.sqrt(Math.max(0,u*u-x*x)))
}
function fit(look,f,i){
 const r=sexRatio(look.sex),transform=v=>mul(v,r),twoHands=Number.isFinite(f.tool?.support);
 const long=legacy(look),upper=31*r,lower=(long?33:30.5)*r,maxReach=upper+lower-.48*r;
 const ctr=mid(f.r.shoulder,f.l.shoulder);
 if(long)f.mid=add(ctr,[0,3,0]);
 const t=f.tool;
 if(t){
  const key=look.item;
  t.axis=unit(t.axis);t.edge=normal(t.axis,t.edge);
  if(t.draw)t.draw=transform(t.draw);
  if(!(look.action==='throw'&&t.flight))t.origin=transform(t.origin)
 }
 for(let k of ['root','mid','head','belt'])f[k]=transform(f[k]);
 f.feet=f.feet.map(transform);
 for(const s of ['r','l']){
   const limb=f[s];
   for(const k of ['hip','knee','shoulder','elbow','fist'])limb[k]=transform(limb[k]);
   if(r!==1)limb.shoulder=add(limb.shoulder,sub(limb.shoulder,transform(ctr)),.9/r-1);
 }
 if(twoHands){
   const guess=mid(f.r.fist,sub(f.l.fist,mul(t.axis,t.support)));
   function seat(){
    const span=mul(t.axis,t.support);
    const origin=fitPair(guess,f.r.shoulder,sub(f.l.shoulder,span),maxReach);
    t.origin=f.r.fist=origin;
    f.l.fist=add(origin,span);
   }
   if(look.action==='hoe'&&(i===9||i===10)){
    // Resolve ground contact after scaling the actor. The head and blade
    // keep their full length, including the 12 cm lip on the leading edge.
    const yaw=Math.atan2(t.axis[0],t.axis[2]);
    const dir=a=>[Math.sin(yaw)*Math.cos(a),Math.sin(a),Math.cos(yaw)*Math.cos(a)];
    let a=-84*rad,b=-34*rad;
    for(let k=0;k<20;k++){
     const x=(a+b)/2;t.axis=dir(x);t.edge=dir(x-Math.PI/2);seat();
     if(Armory.tip(look.item,t)[1]>.25)b=x;else a=x
    }
   }else seat();
 }else{
   if(look.action==='bow'&&t){
    const extra=6.8*(1-r);
    f.r.fist=add(f.r.fist,t.axis,extra);
    t.draw=add(t.draw,t.axis,extra);
   }
   for(let k of ['r','l'])f[k].fist=cap(f[k].fist,f[k].shoulder,maxReach);
   if(t&&!(look.action==='throw'&&t.flight)){
    const left=look.action==='bow'||look.action==='orb';
    t.origin=left?f.l.fist:f.r.fist;
    if(look.action==='bow'){
     if(!t.flight)t.draw=f.r.fist;
     else t.draw=add(add(t.origin,t.axis,6.8),t.edge,look.item==='w25'?-14:-18)
    }
   }
 }
 for(const [k,sign] of [['r',1],['l',-1]])f[k].elbow=elbow(f[k],upper,lower,sign);
 if(t?.flight){
  const ix=clock(look).release;
  const start=i===ix?f:clip(look,ix);
  // Place the first separated cel at the actual string stop or the centre
  // of the thrown knife. Later cels keep the authored ballistic displacement.
  if(i===ix){
   if(look.action==='throw')t.flight=add(f.r.fist,t.axis,4);
   else if(look.action==='bow')t.flight=t.draw;
   else if(look.action==='crossbow')t.flight=add(add(t.origin,t.axis,40),t.edge,5);
  }else{
   const source=Choreography.pose(look,ix);
   if(look.technique&&typeof Accents!=='undefined')Accents.apply(look,source,ix);
   t.flight=add(start.tool.flight,sub(t.flight,source.tool.flight));
  }
  if(look.action==='throw')t.origin=t.flight;
 }
 return f
}
function clip(look,i){
 const source=look.technique?Accents.frame(look,i):i;
 const base=(legacy(look)?LegacyPoses:Choreography).pose(look,source);
 if(look.technique&&typeof Accents!=='undefined')Accents.apply(look,base,i);
 return fit(look,base,i)
}
function pose(look,i,d,raw=null){
 const {rot,point}=camera(d),ratio=sexRatio(look.sex),f=raw||clip(look,i),mode=offMode(look);
 let kite=null,passive=null;
 const secondary=look.action==='block'?look.item:look.off;
 let left=f.l;
 if(mode!=='none'&&isShield(secondary)){
  kite=mode==='held'?Kite.fit(f,i,look.action,point,d,secondary,ratio):Kite.stow(f,secondary,point,ratio);
  if(mode==='held')left={...left,elbow:kite.elbow,fist:kite.hand}
 }else if(mode!=='none'&&['off-book','off-orb'].includes(secondary)){
  if(mode==='back'){
   const frame=Kite.backFrame(f,ratio);
   passive={key:secondary,passive:true,stowed:true,origin:add(frame.mount,frame.V,6),axis:mul(frame.V,-1),edge:cross(frame.N,mul(frame.V,-1))}
  }else{
   const az=f.chest*rad,up=unit([-.12,1,.22]),away=normal(up,[Math.sin(az),0,Math.cos(az)]);
   passive={key:secondary,passive:true,origin:left.fist,axis:up,edge:away}
  }
 }
 const lead=f.feet[0][2]>=f.feet[1][2]?1:-1;
 const legs=['r','l'].map((s,n)=>{
  const leg=f[s],origin=f.feet[n],foot=point(origin),hip=point(leg.hip);
  const rawKnee=leg.knee;
  const knee=point(rawKnee);
  const back=(n?1:-1)===lead;
  const push=back?[0,0,0,0,0,.2,.52,.8,1,1,1,.85,.25,0][i]:0;
  let ankle=point(add(origin,[0,10+push*2,-5.7],ratio));
  // The two limbs coincide in two quarter views. Offset the painted
  // contact on those views while keeping stance and depth order fixed.
  if(d===(lead===1?3:1)||d===(lead===1?7:5)){
    const side=(n?-1:1)*(d<4?1:-1)*lead;
    foot[0]+=side*12*ratio;knee[0]+=side*(back?16:11)*ratio
  }
  if(d%4===0)ankle=add(foot,[0,d===4?-12:-8,0],ratio);
  if(d%2===1)ankle=add(foot,[d>4?4:-4,d===3||d===5?-10:-9,0],ratio);
  return {hip,knee,ankle,foot,n,back}
 });
 const tool=f.tool;
 const axis=tool?{grip:rot(tool.origin),tip:rot(add(tool.origin,tool.axis)),edge:rot(tool.edge)}:null;
 const projectArm=a=>[a.shoulder,a.elbow,a.fist].map(point);
 return {f:{...f,l:left},i,d,rot,point,mode,ratio,lead,a:(d-2)*45,axis,tool,kite,passive,legs,
  head:point(f.head),neck:point(add(f.head,[0,-12,-3],ratio)),tilt:f.tilt||0,belt:point(f.belt),hip:point(f.root),
  right:projectArm(f.r),left:projectArm(left)}
}
return {clip,pose,fit,clock,legacy,camera,variant,offMode,isShield,dirs,names,sexRatio};
})();

;
// Merge painted assemblies with the depth actually rendered by the equipment.
// W26 joints keep their authored drawing order. Only the contact between
// paintings and solid objects is resolved per pixel. All distances are cm.
const Interleave=(()=>{
'use strict';
const {sin,cos,abs,ceil,floor,min,max,hypot}=Math;
const {add}=Kite;
function patch(){
 const c=document.createElement('canvas');c.width=c.height=2;
 const g=c.getContext('2d',{willReadFrequently:true});
 return (w,h)=>{
  if(c.width<w||c.height<h){
   w=max(512,w);h=max(512,h);
   c.width=max(c.width,ceil(w/64)*64);c.height=max(c.height,ceil(h/64)*64);
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  }
  g.resetTransform();g.clearRect(0,0,w,h);return g
 }
}
const reserve=patch(),finish=patch();
function near(A,B,rA=0,rB=rA){
 const u=B[0]-A[0],v=B[1]-A[1],div=1/max(.1,u*u+v*v);
 const z=A[2]+rA,dz=B[2]+rB-z,s=u*div,t=v*div;
 return (x,y)=>z+dz*min(1,max(0,(x-A[0])*s+(y-A[1])*t))
}
function field(name,p,look){
 let points=[],pad=0,z;
 if(name==='portrait'){
  points=[p.head];pad=36;
  z=()=>p.head[2]+12
 }else if(name==='trunk'){
  points=[p.neck,p.belt,p.hip];pad=52;
  if(['robe','hood','death'].includes(look.suit))points.push(...p.legs.map(l=>l.ankle));
  const top=near(p.belt,p.neck,13,12);
  const below=near(p.belt,p.hip,13,13);
  z=(x,y)=>y<p.belt[1]?top(x,y):below(x,y)
 }else if(name.startsWith('leg')){
  const {hip,knee,ankle,foot}=p.legs[Number(name.at(-1))];
  points=[hip,knee,ankle,foot];pad=27;
  const a=near(hip,knee,9.8,8),b=near(knee,ankle,8,6.5);
  z=(x,y)=>y<knee[1]?a(x,y):b(x,y)
 }else{
  const [A,B,D]=name.endsWith('R')?p.right:p.left;
  if(name.startsWith('upper')){points=[A,B];pad=23;z=near(A,B,12,7.6)}
  else if(name.startsWith('fore')){points=[B,D];pad=18;z=near(B,D,7.2,4.4)}
  else if(name.startsWith('hand')){points=[D];pad=15;z=()=>D[2]+5.6}
  else return null
 }
 const X=points.map(v=>v[0]),Y=points.map(v=>v[1]);
 return {box:[min(...X)-pad,min(...Y)-pad,max(...X)+pad,max(...Y)+pad],z}
}
function query({x:a,y:b,z:c,angle,left,top,w,h,width,height,depth},fallback){
 const u=cos(angle),v=sin(angle),su=width/w,sv=height/h;
 const X=u*su,Y=v*su,P=-v*sv,Q=u*sv;
 const R=-a*X-b*Y-left*su,S=-a*P-b*Q-top*sv;
 return (x,y)=>{
  const i=floor(x*X+y*Y+R),j=floor(x*P+y*Q+S),k=j*width+i;
  if(i<0||i>=width||j<0||j>=height)return fallback(x,y);
  const z=depth[k];if(z!==-Infinity)return c+z;
  // The filtered edge may extend one texel past the depth samples.
  const edge=max(i?depth[k-1]:-Infinity,i+1<width?depth[k+1]:-Infinity,
   j?depth[k-width]:-Infinity,j+1<height?depth[k+width]:-Infinity);
  return edge===-Infinity?fallback(x,y):c+edge
 }
}
function shell(name,p,look,opt,zoom){
 const {kite,tool,passive,point}=p;
 if(name==='strap'){
  const a=add(kite.grip,kite.v,min(Kite.types[kite.key][7],26));
  return {box:[a[0]-18,a[1]-18,a[0]+18,a[1]+18],z:()=>a[2]+7}
 }
 if(name==='board'||name==='stowed'&&kite){
  const relief=Kite.relief(kite,opt.detail);
  const z=query(relief,()=>kite.base[2]);
  return {box:Kite.bounds(kite),z}
 }
 const t=name==='primary'?tool:passive;
 if(!t)return null;
 const q=Armory.relief(look,t,point,zoom);
 if(!q)return null;
 const reg=Armory.inspect(look,t),axis=near(point(reg.butt),point(reg.tip));
 const projectile=reg.projectile&&!reg.gone?near(point(reg.projectile.tail),point(reg.projectile.tip)):null;
 const other=projectile||axis;
 let box=Armory.bounds(look,t,point);
 if(look.action==='fish'&&name==='primary'&&opt.line!==false)
  for(let v of Compass.linePoints(look,p))box=Compass.merge(box,[v[0]-12,v[1]-12,v[0]+12,v[1]+12]);
 return {box,z:query(q,other)}
}
function compose(g,look,p,opt,custom=null){
 const T=g.getTransform(),size=hypot(T.a,T.b),sample=Math.abs(size-72/178)<.00001?3:1;
 const zoom=sample===3?sample*size:min(3.25,max(1.18,size));
 const [l,t,r,b]=custom?.bounds||Compass.bounds(look,p,opt);
 const L=floor((l-9)*zoom/sample)*sample,T0=floor((t-9)*zoom/sample)*sample;
 const W=ceil((r+9)*zoom/sample)*sample-L,H=ceil((b+9)*zoom/sample)*sample-T0;
 // Clear the filtering apron too. A smaller cel must never sample the prior cel.
 const ctx=reserve(W,H),out=finish(W+16,H+16),img=out.createImageData(W,H),dst=img.data;
 const depth=new Float32Array(W*H).fill(-Infinity),parts=custom?custom.parts(ctx):Compass.scene(ctx,look,p,{...opt,shadow:false});
 const pieces=parts.map(({name,fn,skin})=>{
  const part=skin||field(name,p,look);
  const surf=part||shell(name,p,look,opt,zoom);
  return surf?{...surf,name,fn,paint:!!part}:null
 }).filter(Boolean).sort((a,b)=>b.paint-a.paint);
 for(const {name,fn,z,box,paint} of pieces){
  // A stowed board whose reverse is visible sits behind the silhouette.
  // The projected crest may otherwise appear through a fitted hairline.
  const farBoard=name==='board'&&p.kite?.stow&&p.kite.n[2]<-.10&&custom;
  const left=max(0,floor(box[0]*zoom)-L-3),top=max(0,floor(box[1]*zoom)-T0-3);
  const w=min(W,ceil(box[2]*zoom)-L+3)-left,h=min(H,ceil(box[3]*zoom)-T0+3)-top;
  if(w<=0||h<=0)continue;
  const x0=L+left,y0=T0+top;
  ctx.resetTransform();ctx.clearRect(0,0,w,h);
  ctx.setTransform(zoom,0,0,zoom,-x0,-y0);
  fn();
  const data=ctx.getImageData(0,0,w,h).data;
  for(let j=0;j<h;j++){
   const y=(y0+j+.5)/zoom;
   let s=j*w*4,k=(j+top)*W+left;
   for(let i=0;i<w;i++,s+=4,k++){
    const alpha=data[s+3];if(!alpha)continue;
    const x=(x0+i+.5)/zoom,v=z(x,y),index=k*4,a=dst[index+3];
    const behind=!paint&&(farBoard&&a>0||v<depth[k]);
    if(behind&&a===255)continue;
    if(!behind&&(alpha>100||a<100))depth[k]=v;
    if(!a||!behind&&alpha===255){
     dst[index]=data[s];dst[index+1]=data[s+1];dst[index+2]=data[s+2];dst[index+3]=alpha
    }else{
     const both=a+alpha-alpha*a/255,front=behind?(both-a)/both:alpha/both;
     dst[index]+=(data[s]-dst[index])*front;
     dst[index+1]+=(data[s+1]-dst[index+1])*front;
     dst[index+2]+=(data[s+2]-dst[index+2])*front;
     dst[index+3]=both
    }
   }
  }
 }
 if(sample===3){
  // Average covered colors on a 3×3 grid per field pixel. Prevents missed
  // diagonal steel and arrows during the final reduction on WebKit.
  const reduced=out.createImageData(W/3,H/3),d=reduced.data;
  let j=0;
  for(let y=0;y<H;y+=3)for(let x=0;x<W;x+=3,j+=4){
   let r=0,g=0,b=0,a=0;
   for(let v=0;v<3;v++)for(let u=0;u<3;u++){
    const i=((y+v)*W+x+u)*4,alpha=dst[i+3];
    r+=dst[i]*alpha;g+=dst[i+1]*alpha;b+=dst[i+2]*alpha;a+=alpha
   }
   if(a){d[j]=r/a;d[j+1]=g/a;d[j+2]=b/a;d[j+3]=a/9}
  }
  out.putImageData(reduced,0,0);
  g.drawImage(out.canvas,0,0,W/3,H/3,L/zoom,T0/zoom,W/zoom,H/zoom);
  return
 }
 out.putImageData(img,0,0);
 g.drawImage(out.canvas,0,0,W,H,L/zoom,T0/zoom,W/zoom,H/zoom)
}
return {compose,brushes:[reserve,finish]};
})();

;
// Registered painted parts with camera-space depth ordering.
// Each draw is independent of the review interface and the animation clock.
const Compass=(()=>{
'use strict';
const {add,dot,mul,unit}=Kite;
const {pose,clip,clock,dirs,names}=BladeRig;
const {abs,min,max,floor,ceil,hypot,PI}=Math;
const defaults=Object.freeze({sex:'m',suit:'plate',finish:'Original',face:'Standard',hair:'Loose',hat:'none',color:'Brown',dye:'Original',gloves:'Outfit',material:'Original',action:'descent',item:'w1',power:true,off:'shield-kite',technique:''});
let loaded;
function init(){return loaded??=Promise.all([Armory.init(),Wardrobe.init(),Kite.init()])}
async function load(look){await init();await Wardrobe.load(look)}
const linePoints=(look,p)=>{
 if(look.action!=='fish')return null;
 const tip=Armory.tip(look.item,p.tool),t=p.i;
 const range=[0,0,0,0,0,0,0,0,0,24,84,150,86,18][t]*(look.power?1:.8);
 const length=[63,57,58,66,78,90,82,75,60,42,40,68,55,58][t];
 const sag=[1,1,1,1,1,1,.9,.65,.56,.22,.18,.7,.8,1][t];
 const lag=[-13,3,28,50,32,4,-26,-46,-33,0,0,0,0,0][t];
 // Carry the line out to a fixed point on the water. Leave the float
 // planted during the final recovery instead of pulling it up with the pole.
 const fly=t>=12?[0,0,look.power?467:403]:
  t===11?[0,106,look.power?396:355]:
  t===10?[2,194,look.power?307:290]:add(tip,[-6,-length*sag,range+lag]);
 const middle=add(mul(add(tip,fly),.5),[4,t>=12?-37:t===11?20:-7-4*sag,-12-abs(lag)/2]);
 return [tip,middle,fly].map(p.point)
};
function fishingLine(g,look,p){
 const [a,b,c]=linePoints(look,p);
 g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(b[0],b[1],c[0],c[1]);
 g.lineWidth=.92;g.strokeStyle='#493828c9';g.stroke();
 g.beginPath();g.arc(c[0],c[1],1.72,0,PI*2);g.fillStyle='#b4451f';g.fill();
 g.lineWidth=.65;g.strokeStyle='#5d2b19';g.stroke();
 if(p.i>=12){
  g.beginPath();g.ellipse(c[0],c[1],p.i===12?5:10,p.i===12?1.5:2.5,0,0,2*PI);
  g.lineWidth=.95;g.strokeStyle='#49878cb8';g.stroke()
 }
}
function rotation(axis){
 return hypot(...axis.slice(0,2))<.01?0:Math.atan2(axis[1],axis[0])+PI/2
}
function grip(look,p,side){
 const {action}=look,{kite,tool:t,point,passive,mode}=p,right=side==='r',arm=right?p.right:p.left;
 const aim=axis=>({held:true,angle:rotation(point(axis)),axis});
 const relaxed={held:false,angle:null,axis:null};
 if(!right&&mode==='held'){
  if(kite)return aim(kite.U);
  if(passive)return passive.key==='off-orb'?relaxed:aim(passive.axis)
 }
 if(t&&Number.isFinite(t.support))return aim(t.axis);
 if(action==='bow'){
   if(!right)return aim(t.axis);
   return t.flight?relaxed:aim(t.axis)
 }
 if(action==='orb')return relaxed;
 if(right&&t)return t.flight&&action==='throw'?relaxed:aim(t.axis);
 if(['jab','cross','block'].includes(action))return aim([.35,.91,.22]);
 return relaxed
}
function gesture(look,p,side){
 const right=side==='r',i=p.i,action=look.action;
 const held=(p.mode==='held'&&!right);
 if(held&&p.passive?.key==='off-orb'||!right&&action==='orb')return {side,pose:'receive'};
 if(action==='offer'&&!right)return {side,pose:'offer'};
 if(action==='spell')return {side,pose:right?(i<3?'loose':'present'):i<3?'loose':'receive'};
 if(action==='orb'&&right&&i>=4&&i<12)return {side,pose:'present'};
 if(action==='bow'&&right)return {side,pose:p.tool.flight?'release':'draw'};
 if(action==='throw'&&right&&p.tool.flight)return {side,pose:'release'};
 return {side,pose:'loose'}
}
function shadow(g,p){
 const fill=(x,y,w,h,opacity)=>{
  g.save();g.translate(x,y);g.scale(w,h);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,'rgba(46,32,15,'+opacity+')');grad.addColorStop(1,'rgba(46,32,15,0)');
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
 };
 const [a,b]=p.legs.map(l=>l.foot);
 fill((a[0]+b[0])/2,p.ground??2,44+abs(a[0]-b[0])*.5,13,.22);
 for(let l of p.legs){
  const h=p.f.feet[l.n][1],f=l.foot;
  fill(f[0],f[1]+h*.97+1,19,5.6,.56-min(.49,h*.04))
 }
}
function scene(g,look,p,opt={}){
 const {f,head,neck,belt,left,right,legs,d,point,kite,tool,passive,mode}=p;
 const {leg,torso,upper,fore,glove,head:portrait}=Wardrobe.make(g,look,p);
 const layers=[];
 const layer=(z,name,fn)=>layers.push({z,name,fn});
 const depth=v=>v[2]-(belt[2]+(neck[2]-belt[2])*min(1,max(0,(v[1]-belt[1])/(neck[1]-belt[1]))));
 const both=Number.isFinite(tool?.support),gear=opt.parts!=='body',body=opt.parts!=='gear';
 if(body&&opt.shadow)shadow(g,p);
 if(body){
  for(const l of legs)layer(-300+l.foot[2],'leg'+l.n,()=>leg(l,l.foot[2]<0));
  layer(0,'trunk',torso);layer(max(3,depth(head)+6),'portrait',portrait)
 }
 if(gear&&kite?.stow)layer(depth(kite.base),'stowed',()=>Kite.draw(g,kite,opt.detail));
 if(gear&&passive&&mode==='back')layer(depth(point(passive.origin)),'stowed',()=>Armory.draw(g,look,passive,point));
 const hook=[],shaft=[];
 for(const arm of [right,left]){
  const [A,B,D]=arm,main=arm===right,sign=(main?1:-1)*(d>4?-1:1);
  const a=depth(A),b=depth(B),t=depth(D);
  const u=a*.75+b*.25,v=b*.55+t*.45;
  const hand=grip(look,p,main?'r':'l'),tag=main?'R':'L';
  const wristZ=t>0&&v>0?max(t,v+.05):t;
  if(gear&&!main&&mode==='held'){
   if(kite){
    const front=kite.n[2]>0,zone=front?max(v,t,u,wristZ)+.5:min(v,t)-.5;
    layer(zone,'board',()=>Kite.draw(g,kite,opt.detail));
    if(!front&&body)layer(v+.2,'strap',()=>Kite.strap(g,kite))
   }else if(passive)layer(t-.05,'secondary',()=>Armory.draw(g,look,passive,point))
  }
  if(body){
   layer(u,'upper'+tag,()=>upper(arm,sign,u<0));
   layer(v,'fore'+tag,()=>fore(arm,sign,v<0));
   layer(wristZ,'hand'+tag,()=>glove(arm,hand.held,wristZ<0,hand.angle,gesture(look,p,main?'r':'l')))
  }
  if(both||main&&look.action!=='orb'&&look.action!=='bow'||!main&&['orb','bow'].includes(look.action))shaft.push(wristZ)
 }
 if(gear&&tool){
  const flying=look.action==='throw'&&tool.flight;
  const seat=flying?depth(point(tool.origin)):min(...shaft)-.12;
  layer(seat,'primary',()=>{
   Armory.draw(g,look,tool,point);
   if(look.action==='fish'&&opt.line!==false)fishingLine(g,look,p)
  })
 }
 return layers.sort((a,b)=>a.z-b.z)
}
function draw(g,look,p,opt={}){
 g.save();
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(opt.flat||!p.tool&&!p.kite&&!p.passive||opt.parts==='body'){
  for(const l of scene(g,look,p,opt))l.fn()
 }else{
  if(opt.shadow&&opt.parts!=='gear')shadow(g,p);
  Interleave.compose(g,look,p,opt)
 }
 if(opt.guides)guides(g,look,p,opt);
 g.restore()
}
function guides(g,look,p,opt={}){
 const {right,left,legs,belt,head,neck,point,kite,tool}=p;
 const {a,b}=g.getTransform(),size=1/Math.hypot(a,b);
 const s=min(2,max(.7,size)),red='#ba452b',ink='#104d50';
 function path(points,color,ring=false){
  const [first,...tail]=points;
  g.beginPath();g.moveTo(...first.slice(0,2));
  for(const v of tail)g.lineTo(...v.slice(0,2));
  g.lineWidth=3.2*s;g.strokeStyle='#fffcecca';g.stroke();
  g.lineWidth=1.55*s;g.strokeStyle=color;g.stroke();
  if(ring)for(const pt of points){
   g.fillStyle='#fffae7';g.beginPath();g.arc(pt[0],pt[1],2.6*s,0,PI*2);
   g.fill();g.stroke()
  }
 }
 if(opt.guides==='body'||opt.guides===true){
  path([p.hip,belt,neck,head],ink,true);
  for(const {hip,knee,ankle,foot} of legs)path([hip,knee,ankle,foot],ink,true)
 }
 for(const side of ['l','r']){
  const arm=side==='r'?right:left,c=side==='r'?red:ink;
  path(arm,c,true);
  const {axis}=grip(look,p,side);
  if(axis)path([-10,10].map(e=>point(add(p.f[side].fist,axis,e))),c)
 }
 if(tool&&!(look.action==='throw'&&tool.gone)){
  const r=Armory.inspect(look,tool);
  path([r.butt,r.grip,r.tip].map(point),red,true);
  path([r.grip,add(r.grip,r.edge,21)].map(point),'#ce8a07');
  if(r.projectile&&!r.gone)path([r.projectile.tail,r.projectile.tip].map(point),red,true)
 }
 if(kite){
  path([kite.hand,kite.center,add(kite.center,kite.N,30)].map(point),ink,true);
  path([-18,18].map(k=>point(add(kite.center,kite.U,k))),ink)
 }
}
function merge(a,b){
 if(!b)return a;
 if(!a)return b.slice();
 return [min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])]
}
function bounds(look,p,opt={}){
 let box=null;
 function pad(v,r){box=merge(box,[v[0]-r,v[1]-r,v[0]+r,v[1]+r])}
 const {head,belt,right,left,legs,tool,kite,passive,point}=p;
 if(opt.parts!=='gear'){
  pad(head,26);pad(belt,30);
  for(let a of [right,left]){pad(a[0],17);pad(a[1],12);pad(a[2],12)}
  for(let l of legs){pad(l.hip,26);pad(l.foot,23);pad(l.knee,15)}
 }
 if(opt.parts!=='body'){
  if(kite)box=merge(box,Kite.bounds(kite));
  if(tool)box=merge(box,Armory.bounds(look,tool,point));
  if(passive)box=merge(box,Armory.bounds(look,passive,point));
  if(look.action==='fish'&&opt.line!==false)for(const v of linePoints(look,p))pad(v,12);
 }
 return box||[-20,-60,20,0]
}
function bank(look,options={}){
 const frames=[],clockInfo=clock(look),raw=clockInfo.times.map((_,i)=>clip(look,i));
 let box=null;
 for(let d=0;d<8;d++){
  let span=null;
  const row=raw.map((f,i)=>{
   const p=pose(look,i,d,f),frame=bounds(look,p,options);
   span=merge(span,frame);return {p,frame}
  });
  box=merge(box,span);frames.push({row,span})
 }
 return {look,frames,box,clock:clockInfo}
}
function frameAt(clockInfo,ms){
 const {duration,times}=clockInfo;
 const n=times.findIndex(x=>x>ms%duration);
 return n===-1?times.length-1:Math.max(0,n-1)
}
return {defaults,init,load,clock,clip,pose,draw,grip,gesture,shadow,scene,dirs,names,linePoints,fishingLine,guides,bounds,merge,bank,frameAt};
})();

;
// Complete painted cels. The only body transform at playback is a uniform
// cell scale and the ground registration. The sprite does not have joints.
// Coordinates below are native sheet pixels from the original transparent art.
const Pigment=(()=>{
'use strict';
const {add,mul}=Kite;
function seat(info,p,item=info.item){
 const {pins,density,pages,columns,rows}=info;
 const [k,n,x,y,u,v,a,b,j,h]=pins[p.i];
 const im=pages[k],width=im.width/columns,height=im.height/rows;
 const source=info.rects?.[n]||[Math.round(n%columns*width),Math.round(Math.floor(n/columns)*height),Math.floor(width),Math.floor(height)];
 const s=1/density[p.i];
 const origin=info.origins?.[p.i]||[p.legs[1].foot[0],p.legs[1].foot[1]+2.3];
 const locate=(sx,sy)=>[origin[0]+(sx-x)*s,origin[1]+(sy-y)*s];
 const rear=locate(x,y),lead=locate(u,v),right=a===null?p.right[2].slice(0,2):locate(a,b);
 let left=j?locate(j,h):p.left[2].slice(0,2);
 if(!j&&p.kite&&!p.kite.stow&&info.off==='shield-kite'){
  // Use the pose that the artist saw, not each replacement shield's
  // off-arm solve, for completely hidden grips. Pull the far hand in
  // behind the user's jaw and shoulder during the east follow-through.
  left=Kite.fit(p.f,p.i,info.action,p.point,p.d,'shield-kite',p.ratio).grip.slice(0,2);
  if(p.d===2&&p.i>=7&&p.i<=12){left[0]-=7;left[1]+=3}
  if(p.d===2&&info.sex==='w'&&p.i>=6&&p.i<=8){left[0]-=[-2,6,2][p.i-6];left[1]+=[3,4,1][p.i-6]}
 }
 // An occluded palm is free to follow a visible one on a straight handle.
 // Keep the skeletal depth and the signed distance along the rigid tool.
 if(Number.isFinite(p.tool?.support)&&info.action!=='bow'&&((a===null)!=(j==null))){
  const delta=p.point(mul(p.tool.axis,p.tool.support));
  if(a===null){right[0]=left[0]-delta[0];right[1]=left[1]-delta[1]}
  else left=[right[0]+delta[0],right[1]+delta[1]]
 }
 if(info.action==='bow'&&!p.tool.flight){
  // At brace, the string cannot lie inside the bow. Keep the string hand
  // and grip within their gauntlets. An invisible palm follows the rig.
  const delta=Kite.add(p.right[2],p.left[2],-1);
  if(a===null){right[0]=left[0]+delta[0];right[1]=left[1]+delta[1]}
  else if(!j){left=[right[0]-delta[0],right[1]-delta[1]]}
  const dx=right[0]-left[0],dy=right[1]-left[1],dz=delta[2];
  const brace=item==='w26'?18:14,minD=Math.hypot(6.8,brace);
  const planar=Math.hypot(dx,dy),length=Math.hypot(planar,dz);
  const wanted=Math.max(minD,Math.min(Math.hypot(6.8,72),length));
  if(planar>.01&&Math.abs(length-wanted)>.00001){
   const k=(Math.sqrt(Math.max(0,wanted*wanted-dz*dz))/planar-1);
   const r=a===null?1:j?.5:0;
   right[0]+=dx*k*r;right[1]+=dy*k*r;
   left[0]-=dx*k*(1-r);left[1]-=dy*k*(1-r)
  }
 }
 const mount=p.kite?.stow&&p.d===2&&info.action==='channel'?[-[3,3,4,6,7,8,9,11,12,13,13,11,7,4][p.i],3]:[0,0];
 const correction=!info.compact&&sleeve(info,p,right,left);
 return {info,im,source,s,rear,lead,right,left,mount,correction,visibleR:!!correction||a!==null,visibleL:j!=null,where:locate(...source)}
}
// Restore an occluded wrist when the elbow is the last solid painted landmark.
// Use the same sleeve and closed gauntlet that the costume rig uses, then
// let the depth compositor pass the shaft between fingers and forearm.
function sleeve(info,p,right,left){
 const {d,i}=p,tag=info.sex+'-'+info.action+'-'+d;
 if(info.guideTechnique&&info.pins[i][6]!==null)return null;
 const [a,b,c]=p.right;
 let hinge;
 if(tag==='w-crossbow-2'&&info.guideTechnique){
  hinge=[b[0],b[1]+1,b[2]]
 }else if(tag==='w-crossbow-4'||tag==='w-wand-4'){
  const wand=tag==='w-wand-4';
  hinge=[b[0]-1,b[1]+(wand?3:2),b[2]];
  if(wand){
   right[0]=c[0]-1.5;
   right[1]=c[1]+.8
  }
 }else if(tag==='m-hoe-2'&&i>=9&&i<=11){
  hinge=[b[0]-2.5,b[1]+.8,b[2]]
 }else if(tag==='w-hoe-4'&&i>=3&&i<=10){
  hinge=[b[0],b[1]+1.5,b[2]]
 }else if(tag==='w-backhand-4'&&[0,1,12,13].includes(i)){
  hinge=[b[0],b[1]+2,b[2]];right[0]=c[0];right[1]=c[1]
 }else return null;
 return [a,hinge,[...right,c[2]]]
}
function complete(g,q,p,look,left=false){
 const [a,b,c]=p.left;
 const arm=left?[a,b,[...q.left,c[2]]]:q.correction;
 const suit=Wardrobe.make(g,look,p);
 const angle=Compass.grip(look,fitted(look,p,q),left?'l':'r').angle;
 g.save();
 if(look.suit==="plate"&&look.finish==="Original"&&"filter" in g)g.filter="sepia(38%) saturate(125%) brightness(1.04) contrast(84%)";
 suit.fore(arm,left?-1:1,false,true);
 suit.glove(arm,true,false,angle,{side:left?'l':'r'});
 g.restore()
}
function body(g,q,p,look){
 if(look.cloak)return Drape.strike(g,q,p,look,figure);
 figure(g,q,p,look)
}
function figure(g,q,p,look){
 torso(g,q,p,look);
 if(!q.info.compact&&q.info.action==='hoe'&&q.info.sex==='w'&&p.d===4)complete(g,q,p,look,true);
 if(q.correction)complete(g,q,p,look)
}
function torso(g,q,p,look){
 if(typeof Tailor!=='undefined'&&Tailor.draw(g,q,p,look))return;if(!Tailor.preset(look))throw Error("Missing requested outfit frame");
 const finish=look.finish;
 const image=typeof PaintPalette!=='undefined'?PaintPalette.image(q.info,q.im,finish,true):q.im;
 const [x,y,w,h]=q.source;
 // Field cels already include their antialias coverage. When compositing
 // at an integer multiple, reuse that coverage through the resolve pass.
 const tr=g.getTransform(),z=Math.hypot(tr.a,tr.b)*q.s;
 const direct=q.info.compact&&z>=.999&&Math.abs(z-Math.round(z))<.00001;
 const smooth=g.imageSmoothingEnabled;
 if(direct)g.imageSmoothingEnabled=false;
 g.drawImage(image,x,y,w,h,q.where[0],q.where[1],w*q.s,h*q.s);
 if(direct)g.imageSmoothingEnabled=smooth
}
function registerTool(look,p,q){
 const t=p.tool;if(!t)return null;
 // Resolve native measurements back into a rigid object in the original
 // camera. Keep the authored through-screen depth and signed handedness.
 const {point}=p;
 const X=point([1,0,0]),Y=point([0,1,0]),Z=point([0,0,1]);
 const inverse=pt=>[Kite.dot(pt,X),Kite.dot(pt,Y),Kite.dot(pt,Z)];
 const at=(pos,depth)=>inverse([...pos.slice(0,2),depth]);
 const delta=(a,b)=>add(a,b,-1);
 const R=at(q.right,p.right[2][2]),L=at(q.left,p.left[2][2]);
 const {action}=look;
 let tool={...t,origin:action==='orb'||action==='bow'?L:R};
 const released=t.flight&&Compass.clock(look).release;
 const inFlight=t.flight&&p.i>released;
 if(action==='throw'&&t.flight)tool={...t,flight:add(R,t.axis,4),origin:add(R,t.axis,4)};
 if(action==='bow'){
  const brace=look.item==='w25'?14:18;
  const offset=add(add(L,t.axis,6.8),t.edge,-brace);
  tool.draw=t.flight?offset:R;
  if(!t.flight){
   // Resolve the bow plane around the actual nock and arrow shelf.
   // This keeps the resting arrow on the riser instead of above the wrist.
   const u=delta(R,L),length=Math.hypot(...u),v=Kite.unit(u);
   const h=6.8/length,d=Math.sqrt(1-h*h);
   let n=Kite.normal(v,t.axis);
   // Roll the resting short bow clear of the cheek around the line
   // through the two grips. Fall back to the guide before the draw.
   if(look.sex==='w'&&p.d===1&&look.item==='w25'&&['archery.knee-shot','archery.pinning-shot'].includes(look.technique)&&p.i<=2){
    const side=Kite.cross(v,n),k=[.25,.14,.055][p.i];
    n=Kite.unit(add(n,side,Math.sign(point(side)[0])*k))
   }
   tool.axis=add(mul(n,d),v,h);
   tool.edge=add(mul(n,h),v,-d)
  }
  if(t.flight){
   const anchor=add(add(t.origin,t.axis,6.8),t.edge,-brace);
   tool.flight=add(t.flight,delta(offset,anchor))
  }
 }else if(Number.isFinite(t.support)&&q.visibleL&&q.visibleR){
  const target=delta(L,R),unit=Kite.unit(target);
  const axis=mul(unit,Math.sign(t.support));
  const edge=Kite.normal(axis,t.edge);
  if(Kite.dot(t.axis,axis)>.52){
   tool.axis=axis;tool.edge=edge;
   if(t.flight){
    const launch=add(add(t.origin,t.axis,40),t.edge,5);
    tool.flight=add(t.flight,delta(add(add(R,axis,40),edge,5),launch))
   }
  }
 }
 if(action==='book'){
  // The page pivots about the center between the gauntlets. A slight
  // turn toward the reader keeps the spine and paper legible together.
  const yaw=[0,0,.02,.06,.09,.11,.13,.16,.19,.19,.19,.15,.08,.02][p.i];
  const spin=([x,y,z])=>[x*Math.cos(yaw)-z*Math.sin(yaw),y,x*Math.sin(yaw)+z*Math.cos(yaw)];
  const center=add(tool.origin,tool.axis,15);
  tool.axis=spin(tool.axis);tool.edge=spin(tool.edge);
  tool.origin=add(center,tool.axis,-15)
 }
 if(action==='hoe'){
  // Unlike a sword, a smooth shaft can slide in the gauntlets. Keep
  // its physical length. Let the blade settle into the same earth plane
  // at contact while both measured palms remain on the handle.
  const t0=Armory.tip(look.item,tool);
  const slip=[0,0,0,0,0,0,2,7,15,0,0,10,5,0][p.i];
  const reach=p.i===9||p.i===10?(.25-t0[1])/tool.axis[1]:slip;
  tool.shift=Math.max(-16,Math.min(30,reach));
  tool.origin=add(tool.origin,tool.axis,tool.shift)
 }
 if(inFlight){
  const launch=Compass.pose(look,released,p.d);
  const start=registerTool(look,launch,seat(q.info,launch,look.item));
  tool.flight=add(t.flight,delta(start.flight,launch.tool.flight));
  if(action==='throw')tool.origin=tool.flight
 }
 return tool
}
// Each painting is one image. Depth below only affects the equipment.
// Occlusion uses the shoulder and wrist depth in the matching camera,
// while fingertips are anchored to measured positions in the painting.
function surface(q,p){
 const {head,belt,neck,legs}=p;
 const spans=[];
 function joint(a,b,radius,end=radius){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const div=1/Math.max(.01,x*x+y*y);
  spans.push({a,x,y,z,div,radius,dr:end-radius,
   x0:Math.min(a[0],b[0])-radius,x1:Math.max(a[0],b[0])+radius,
   y0:Math.min(a[1],b[1])-radius,y1:Math.max(a[1],b[1])+radius})
 }
 joint(belt,neck,18,18);joint(head,head,14);
 for(const [arm,pt,visible] of [[p.right,q.right,q.visibleR],[p.left,q.left,q.visibleL]]){
  const [a,b,c]=arm;
  // The strapped forearm stays behind its own shield. Its photographed
  // elbow may differ from the measured hand by more than the rim depth.
  if(arm===p.left&&p.kite&&!p.kite.stow&&p.kite.n[2]>.08)continue;
  if(p.kite?.key==='shield-tower'&&!p.kite.stow&&p.d===5&&p.i>=8&&p.i<=11&&arm===p.right){
   // In the southwestern follow-through the upper arm is behind
   // the near rim. Only the extended forearm emerges beyond it.
  }else joint(a,b,12,8);
  if(!visible)continue;
  const hand=[...pt,c[2]];
  joint(b,hand,8,4);
  joint(hand,hand,7.4)
 }
 const tower=p.kite?.key==='shield-tower'&&!p.kite.stow;
 for(const l of legs){
  joint(l.hip,l.knee,11,9);joint(l.knee,l.ankle,9,6)
 }
 const z=(x,y)=>{
  let result=belt[2]+(tower&&p.d===4?-14:6);
  for(const s of spans){
   if(x<s.x0||y<s.y0||x>s.x1||y>s.y1)continue;
   const dx=x-s.a[0],dy=y-s.a[1],t=Math.max(0,Math.min(1,(dx*s.x+dy*s.y)*s.div));
   const ex=dx-s.x*t,ey=dy-s.y*t,radius=s.radius+s.dr*t;
   const margin=radius*radius-ex*ex-ey*ey;
   if(margin>0)result=Math.max(result,s.a[2]+t*s.z+Math.sqrt(margin)*.87)
  }
  return result
 };
 const [x,y]=q.where;
 return {box:[x-14,y-24,x+q.source[2]*q.s+14,y+q.source[3]*q.s],z}
}
function fitted(look,p,q){
 let kite=p.kite;
 if(kite){
  const delta=kite.stow?[...q.mount,0]:[q.left[0]-p.left[2][0],q.left[1]-p.left[2][1],0];
  kite={...kite,base:add(kite.base,delta),grip:add(kite.grip,delta)}
 }
 const tool=registerTool(look,p,q);
 return {...p,kite,tool}
}
function draw(g,info,look,p,opt={}){
 const q=seat(info,p,look.item);
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const visible=opt.parts!=='gear',gear=opt.parts!=='body';
 if(opt.shadow&&visible){
  const legs=p.legs.map(v=>({...v,foot:[...(v.back?q.rear:q.lead),v.foot[2]]}));
  const feet=p.f.feet.map((v,n)=>[v[0],0,v[2]]);
  Compass.shadow(g,{...p,legs,ground:(q.lead[1]+q.rear[1])/2,f:{...p.f,feet}})
 }
 if(!gear||!p.kite&&!p.tool){
  if(visible)body(g,q,p,look)
 }else{
  const actual=fitted(look,p,q),{kite,tool}=actual,skin=surface(q,p);
  if(look.cloak)skin.box=Compass.merge(skin.box,[-100,-200,100,28]);
  const bounds=Compass.merge(skin.box,Compass.bounds(look,actual,opt));
  const parts=ctx=>{
   const pieces=[];
   if(visible)pieces.push({name:'painting',skin,fn:()=>body(ctx,q,p,look)});
   if(kite)pieces.push({name:'board',fn:()=>Kite.draw(ctx,kite,opt.detail)});
   if(tool)pieces.push({name:'primary',fn:()=>{
    Armory.draw(ctx,look,tool,p.point);
    if(look.action==='fish'&&opt.line!==false)Compass.fishingLine(ctx,look,actual)
   }});
   return pieces
  };
  Interleave.compose(g,look,actual,opt,{parts,bounds})
 }
 if(opt.guides)overlay(g,info,p,look);
 g.restore()
}
function overlay(g,info,p,look=setup(info)){
 g.save();const q=seat(info,p,look.item);
 // The pose used to attach the weapon is the source of these guides.
 const mounted=fitted(look,p,q);
 const tool=mounted.tool;
 const link=(a,b,color)=>{
  g.beginPath();g.moveTo(...a.slice(0,2));g.lineTo(...b.slice(0,2));
  g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2.8;g.stroke();
  g.strokeStyle=color;g.lineWidth=1.25;g.stroke()
 };
 if(tool&&!tool.gone){
  const origin=p.point(tool.origin);
  link(origin,p.point(add(tool.origin,tool.axis,27)),'#006c70');
  link(origin,p.point(add(tool.origin,tool.edge,14)),'#b45113')
 }
 if(mounted.kite){
  const board=mounted.kite;
  link(board.base,add(board.base,board.n,28),'#1264b9')
 }

 {
  const ring=(pt,col)=>{g.beginPath();g.arc(pt[0],pt[1],4,0,Math.PI*2);g.lineWidth=3;g.strokeStyle='white';g.stroke();g.lineWidth=1.6;g.strokeStyle=col;g.stroke()};
  for(const v of [q.visibleL&&q.left,q.visibleR&&q.right,q.rear,q.lead])if(v)ring(v,'#006c70');
  for(const v of [p.left[2],p.right[2],p.legs[0].foot,p.legs[1].foot])ring(v,'#c94219')
 }
 g.restore()
}
function setup(info,options={}){
 const {action,item,sex,suit,power,off}=info;
 return {...Compass.defaults,action,item,sex,suit,power,off,...options}
}
return {seat,draw,setup,registerTool};
})();

;
// Shared, restricted selection model for the renderer, catalog and local notebooks.
const Cabinet=(()=>{
'use strict';
const {actions,items,skills}=FolioData;
const {defaults}=Compass;
const suits={plate:'Plate mail',knight:'Knight',sunburst:'Sunburst',gothic:'Gothic',milanese:'Milanese',chain:'Chain mail',leather:'Leather',studded:'Studded leather',tunic:'Tunic',work:'Work shirt',courier:'Courier',embroidered:'Embroidered',robe:'Robe',hood:'Hooded robe',death:'Death robe'};
const hats={none:'None',leather:'Leather cap',wool:'Wool cap',steel:'Steel helm','head-1':'Mail coif','head-3':'Cloth hood','head-4':'Wizard’s hat','head-5':'Silver circlet','dojo-8':'Gale’s laurel'};
const label=id=>items[id]?.title||'Empty hands';
const title=s=>s[0].toUpperCase()+s.slice(1);
const secondary=['none','shield-kite','shield-wooden','shield-iron','shield-tower','off-book','off-orb'];
const skins=['Standard','Light','Dark'];
const modes=['paint','rig','compare','all','old'];
const actionsFor=item=>Object.values(actions).filter(a=>a.items.includes(item));
const paired=item=>Boolean(items[item]?.variant);
const validOff=(item,off)=>paired(item)&&secondary.includes(off)?off:'none';
const variants=look=>look.technique?Accents.items(look.technique):actions[look.action].items.slice();
const keyOf=look=>look.technique||look.action;
const skill=id=>Accents.skills.get(id);
const family=look=>look.technique?title(skill(look.technique).discipline):actions[look.action].group;
const name=look=>skill(look.technique)?.name||actions[look.action].title;
const detail=look=>look.technique?Accents.description(look.technique):actions[look.action].beat;
function rigLook(id,pref=defaults,item=null){
 const isSkill=!!skill(id);
 const choices=isSkill?Accents.items(id):actions[id].items;
 const target=choices.includes(item)?item:isSkill?Accents.primary(id):choices[0];
 const action=isSkill?Accents.action(id,target):id;
 return {...defaults,...pref,action,item:target,technique:isSkill?id:'',off:validOff(target,pref.off)}
}
function paintedItems(info){
 const options=actions[info.action].items;
 // Each action has an authored compatibility list. The bow string is
 // refitted per bow and the two-handed weapons slide through rigid grips.
 return options.slice()
}
const options=sex=>{
 const w=Wardrobe.options(sex);
 return {suit:w.suits,finish:Object.keys(CutPlate.ramps),sex:['m','w'],face:skins,hair:w.hair,color:w.colors,hat:w.hats,dye:w.dyes,gloves:w.gloves,material:Armory.materials}
};
function sanitize(look){
 if(!look||typeof look!=='object')throw Error('Missing look');
 const base={...defaults},id=keyOf(look);
 if(!Object.hasOwn(actions,id)&&!skill(id))throw Error('No such clip');
 if(!variants(look).includes(look.item)||look.off!==validOff(look.item,look.off))throw Error('Unknown equipment');
 for(const [key,values] of Object.entries(options(look.sex))){
  if(!values.includes(look[key]))throw Error('Unsupported '+key);base[key]=look[key]
 }
 if(typeof look.power!=='boolean')throw Error('Missing emphasis');
 const result=rigLook(id,{...base,off:look.off,power:look.power},look.item);
 if(look.action!==result.action)throw Error('Mismatched movement');
 return result
}
return {actions,options,paintedItems,paired,sanitize,secondary,skill}
})();

const SkillCels=(()=>{
 'use strict';
 const keys=new Set(['swords.iron-guard','fencing.riposte','fencing.mirror-riposte']);
 const brace=[0,1,1,2,2,3,4,4,5,5,5,4,2,0];
 const parry=[0,1,1,1,2,3,3,4,5,5,4,3,2,0];
 const reverse=[0,1,2,3,4,5,6,7,8,9,10,11,12,13];
 const repeat=[0,3,6,7,8,9,8,7,8,9,10,11,12,13];
 // Phrase the same fourteen paintings with a different gather, stroke,
 // recoil or reverse. Contact remains at the authored marker.
 const casting={
  'magery.sunlance':[0,2,4,5,6,7,7,7,8,9,10,11,12,13],
  'magery.fireball':[0,1,2,2,3,3,4,5,7,9,10,11,12,13],
  'magery.mana-siphon':[0,2,4,5,6,7,8,9,10,10,8,6,3,0],
  'magery.crystal-shard':[0,1,2,3,3,4,3,5,7,9,11,12,13,13],
  'magery.rewrite':[0,1,2,3,5,6,7,8,9,10,11,12,13,13],
  'magery.unwrite':[13,12,11,10,9,8,7,6,5,4,3,2,1,0]
 };
 function frame(look,i){
  const id=look.technique;
  if(!id)return i;
  if(casting[id]&&(look.action==='channel'||look.action==='book'))return casting[id][i];
  if(keys.has(id))return (id==='swords.iron-guard'?brace:parry)[i];
  if(id==='swords.pommel-strike')return reverse[i];
  if(id==='fencing.redouble'||id==='fencing.backstab')return repeat[i];
  return Accents.frame(look,i)
 }
 function pose(look,p){
  if(!look.technique)return p;
  const i=frame(look,p.i);
  const retimed=Accents.frame(look,p.i)!==i;
  if(!retimed)return {...p,i};
  // Use the correct full-body stance and screen depth for the hand-painted
  // key. A single-hand blade takes its technique axis into the fitted fist.
  const actor=Compass.pose({...look,technique:''},i,p.d);
  let tool=p.tool&&!Number.isFinite(p.tool.support)?p.tool:actor.tool;
  const id=look.technique;
  if(tool&&!Number.isFinite(tool.support)&&(id==='swords.pommel-strike'||id==='fencing.mirror-riposte')){
   const amount=[0,.12,.35,.63,.83,.96,1,1,1,1,.95,.68,.26,0][p.i];
   const axis=Kite.unit(Kite.add(tool.axis,id==='swords.pommel-strike'?[.12,.17,.42]:[.28,.08,.15],amount));
   tool={...tool,axis,edge:Kite.normal(axis,tool.edge)}
  }
  return {...actor,tool,f:{...actor.f,tool}}
 }
 return {pose,frame}
})();

;
const StudioArt=(()=>{
const {merge}=Compass;
function painting(info,look,d,group){
 let span=null;
 const row=group.row.map(({p})=>{
  if(look.technique)p=SkillCels.pose(look,p);
  const seat=Pigment.seat(info,p,look.item),tool=Pigment.registerTool(look,p,seat);
  let frame=Compass.bounds(look,p,{parts:'body'});
  const [x,y,w,h]=seat.source;
  const center=[seat.where[0]+w*seat.s/2,seat.where[1]+h*seat.s/2];
  for(const pt of [seat.rear,seat.lead,seat.right,seat.left]){
   frame=merge(frame,[pt[0]-13,pt[1]-13,pt[0]+13,pt[1]+13])
  }
  if(tool)frame=merge(frame,Armory.bounds(look,tool,p.point));
  if(p.kite){
   const [a,b,c,e]=Kite.bounds(p.kite),dx=p.kite.stow?seat.mount[0]:seat.left[0]-p.left[2][0],dy=p.kite.stow?seat.mount[1]:seat.left[1]-p.left[2][1];
   frame=merge(frame,[a+dx,b+dy,c+dx,e+dy])
  }
  if(look.action==='fish')frame=merge(frame,Compass.bounds(look,{...p,tool}));
  frame=merge(frame,[center[0]-w*seat.s*.36,center[1]-h*seat.s*.46,center[0]+w*seat.s*.36,center[1]+h*seat.s*.46]);
  if(look.hat!=='none')frame=merge(frame,[p.head[0]-27,p.head[1]-42,p.head[0]+27,p.head[1]+12]);
  span=merge(span,frame);
  return {p,frame,seat,tool}
 });
 return {kind:'paint',info,look,d,row,span,clock:Compass.clock(look)}
}
function render(g,layer,i,opt){Pigment.draw(g,layer.info,layer.look,layer.row[i].p,opt)}
return {painting,render}
})();
const FieldBank=(()=>{
 'use strict';
 function requireValue(test,reason){if(!test)throw Error('Invalid field library. '+reason)}
 function line(technique){
  if(['archery.knee-shot','archery.pinning-shot'].includes(technique))return 'low';
  if(['archery.gale-shot','archery.far-shot'].includes(technique))return 'high';
  return 'base'
 }
 const pair=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
 function open(image,record,scale=72/178){
  requireValue(image&&image.width&&image.height&&record?.dims?.[0]===image.width&&record?.dims?.[1]===image.height,'Atlas size');
  const {action,sex,records,look,clock}=record;
  requireValue(Number.isFinite(scale)&&scale>0,'Scale');
  requireValue(Object.hasOwn(Cabinet.actions,action)&&['m','w'].includes(sex)&&look?.action===action&&look.sex===sex,'Identity or action');
  requireValue(records?.length===8&&clock?.times?.length===14,'Directions or keys');
  requireValue(clock.duration>0&&clock.times[0]===0&&clock.times.every((t,i)=>Number.isFinite(t)&&t<clock.duration&&(i===0||t>clock.times[i-1])),'Clock');
  const unique=new Set(),plates=[];
  for(const bearing of records){
   const {d,frames}=bearing;
   requireValue(Number.isInteger(d)&&d>=0&&d<8&&!unique.has(d)&&Compass.dirs[d]===bearing.code,'Bearing');
   requireValue(frames?.length===14,'Frame count');unique.add(d);
   const info={...look,d,compact:true,columns:14,rows:1,palette:false,faces:[],belts:[],guideTechnique:look.technique,rects:[],pins:[],origins:[],density:[],files:['field/'+sex+'-'+action],pages:[image]};
   for(const [i,v] of frames.entries()){
    const [x,y,w,h]=v.rect||[];
    requireValue([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>=1&&h>=1&&x+w<=image.width&&y+h<=image.height,'Source rectangle');
    for(const k of ['rear','lead','right','left','head','belt','pivot'])requireValue(pair(v[k]),'Point '+k);
    requireValue(Array.isArray(v.seen)&&v.seen.length===2&&v.seen.every(x=>typeof x==='boolean'),'Visibility flags');
    const pt=(p,visible=true)=>visible?[x+p[0],y+p[1]]:[null,null];
    info.rects.push(v.rect);info.faces.push(pt(v.head));info.belts.push(pt(v.belt));
    info.pins.push([0,i,...pt(v.rear),...pt(v.lead),...pt(v.right,v.seen[0]),...pt(v.left,v.seen[1])]);
    info.origins.push([(v.rear[0]-v.pivot[0])/scale,(v.rear[1]-v.pivot[1])/scale]);
    info.density.push(scale)
   }
   plates[d]=info
  }
  function choose(item=look.item,off=look.off,material=look.material,technique=look.technique||'',style={}){
   requireValue(line(technique)===line(look.technique),'Aim painting');
   if(technique)requireValue(!!Cabinet.skill(technique)&&Accents.items(technique).includes(item)&&Accents.action(technique,item)===action,'Technique or weapon');
   requireValue(Cabinet.paintedItems(plates[0]).includes(item),'Grip family');
   requireValue(off==='none'||Cabinet.paired(item)&&Object.hasOwn(Kite.types,off),'Off hand');
   const variant=Pigment.setup(plates[0],{...style,item,off,material,technique});
   const timing=Compass.clock(variant);
   return {look:variant,clock:timing}
  }
  // Request a single bearing for visible actors. Bind the full set only for review.
  function panel(group,d){
   const row=group.clock.times.map((_,i)=>({p:Compass.pose(group.look,i,d)}));
   return StudioArt.painting(plates[d],group.look,d,{row})
  }
  function bind(...options){
   const group=choose(...options);
   return {...group,panels:plates.map((_,d)=>panel(group,d))}
  }
  function bearing(d,...options){
   requireValue(Number.isInteger(d)&&d>=0&&d<8,'Bearing');
   const group=choose(...options);
   return {...group,main:panel(group,d)}
  }
  return {look,clock,bind,bearing,scale,plates,bytes:image.width*image.height*4}
 }
 return {open,line}
})();

;
// Runtime finishes for reviewed whole paintings. Apply to the body page
// before the independent sword and shield are drawn. No sprite transforms.
// Supply an optional info.palette following the same schema as descent below.
// Set enabled only after reviewing that exact bank. False disables any preset.
// Each cells[j] uses the native pixels of the page identified by pins[j][0].
// [head x, head y, protected x radius, protected y radius, optional list
// of foreground armor polygons, optional relative long-hair polygon].
// The optional long-hair polygon uses integer coordinates offset from the
// head center. The absolute armor polygons remain in sheet coordinates.
const PaintPalette=(()=>{
'use strict';
const descent={
 0:{enabled:true,files:["descent0-a"],sizes:[[1173,1341]],cells:[
  [141,72,28,32.2],
  [433.5,72,28,32.2],
  [727.5,74.1,28,32.2],
  [1022,76.2,28,32.2],
  [142,412.2,28,32.2],
  [434.5,412.2,28,32.2],
  [730.1,411.2,28,32.2],
  [1030.9,411.2,28,32.2],
  [151.4,744.1,28,32.2,[[159.7,720.2,165.9,717.1,176.3,722.3,182.5,730.6,181.5,751.4,173.2,751.4,170,737.9,166.9,728.5]]],
  [445.9,748.2,28,32.2],
  [738.4,749.3,28,32.2],
  [1031.4,751.3,28,32.2],
  [150.3,1079.1,28,32.2],
  [437.7,1077,28,32.2]
 ]},
 1:{enabled:true,files:["descent1-a"],sizes:[[1173,1341]],cells:[
  [139.3,69.1,28.6,32.8],
  [435.9,69.1,28.6,32.8],
  [727.7,75.5,28.6,32.8],
  [1018.5,75.5,28.6,32.8],
  [137.2,410.5,28.6,32.8,[[148.9,377.7,162.6,375.6,185.9,403.1,194.3,419,185.9,438,156.3,443.3,166.8,424.3,166.8,408.4],[118.2,434.8,124.6,429.5,135.1,424.3,146.8,422.1,155.2,428.5,158.4,436.9,157.3,444.4,145.7,456,123.5,452.8]]],
  [446.7,410.5,28.6,32.8],
  [736.1,411.6,28.6,32.8],
  [1036.2,413.7,28.6,32.8],
  [163.3,747.6,28.6,32.8],
  [478,750.8,28.6,32.8],
  [772.8,755,28.6,32.8],
  [1064.3,756.1,28.6,32.8],
  [163.1,1079.4,28.6,32.8],
  [439.1,1077.3,28.6,32.8]
 ]},
 2:{enabled:true,files:["rising-a","falling-a"],sizes:[[1619,971],[1619,971]],cells:[
  [193.2,89.8,43.2,49.6],
  [602.8,91.4,43.2,49.6],
  [998.8,102.6,43.2,49.6,[[990.8,118.6,997.2,115.4,1008.4,115.4,1019.6,123.4,1019.6,139.4,1010,145.8,1008.4,176.2,990.8,176.2,994,142.6,990.8,136.2]]],
  [1404.8,104.2,43.2,49.6,[[1384,101,1388.8,91.4,1398.4,88.2,1406.4,89.8,1414.4,99.4,1414.4,110.6,1412.8,121.8,1422.4,169.8,1388.8,169.8,1393.6,121.8,1385.6,113.8]]],
  [199.2,592.8,43.2,49.6,[[117.6,556,143.2,533.6,175.2,565.6,205.6,604,213.6,612,216.8,624.8,208.8,636,197.6,640.8,156,655.2,157.6,621.6,176.8,612]]],
  [609.2,602.4,43.2,49.6,[[598,552.8,601.2,543.2,618.8,541.6,633.2,551.2,636.4,564,650.8,594.4,655.6,623.2,639.6,637.6,618.8,653.6,564.4,655.2,564.4,637.6,577.2,621.6,591.6,616.8,620.4,621.6,620.4,592.8,615.6,575.2,607.6,567.2]]],
  [1031,602.4,43.2,49.6],
  [1430.6,607.2,43.2,49.6],
  [1002.7,104.7,44.6,51.3],
  [1414.3,111.3,44.6,51.3],
  [212,589.4,44.6,51.3],
  [620.4,590.4,44.6,51.3],
  [1002.6,579.9,44.6,51.3],
  [1393.8,574.9,44.6,51.3]
 ]},
 3:{enabled:true,files:["descent3-a"],sizes:[[1173,1341]],cells:[
  [143.5,73.2,28.4,32.6],
  [430.7,72.1,28.4,32.6],
  [722.5,74.2,28.4,32.6],
  [1014.9,76.2,28.4,32.6],
  [138.1,419.8,28.4,32.6],
  [437.4,425.1,28.4,32.6],
  [737.8,426.1,28.4,32.6,[[725.1,426.1,729.3,416.6,737.8,413.4,745.1,416.6,745.1,427.1,743,432.4,742,458.7,717.8,465,726.2,433.4]]],
  [1036.5,430.3,28.4,32.6],
  [149.7,771.6,28.4,32.6],
  [430.4,776.9,28.4,32.6],
  [729,779,28.4,32.6],
  [1032.4,781.1,28.4,32.6],
  [153.5,1094.1,28.4,32.6],
  [436.4,1082.5,28.4,32.6]
 ]},
 4:{enabled:true,files:["descent4-a"],sizes:[[1173,1341]],cells:[
  [147.5,72.2,29.3,33.7],
  [443.2,72.2,29.3,33.7],
  [735.7,75.4,29.3,33.7],
  [1024.9,77.6,29.3,33.7],
  [146.9,418,29.3,33.7],
  [442,419.1,29.3,33.7],
  [736.2,427.8,29.3,33.7],
  [1021.6,433.2,29.3,33.7],
  [140.9,746.7,29.3,33.7],
  [434.9,750.1,29.3,33.7],
  [725.2,751.2,29.3,33.7],
  [1018.7,750.2,29.3,33.7],
  [141.5,1072.6,29.3,33.7],
  [441.4,1071.4,29.3,33.7]
 ]},
 5:{enabled:true,files:["descent5-a"],sizes:[[1173,1341]],cells:[
  [156.4,74.7,30.5,35],
  [448,74.8,30.5,35],
  [742.8,74.7,30.5,35],
  [1039.5,79.2,30.5,35],
  [153.3,420.1,30.5,35],
  [439.2,422.5,30.5,35],
  [733.4,424.7,30.5,35],
  [1031,429.4,30.5,35],
  [137.2,757.4,30.5,35],
  [412.7,758.5,30.5,35],
  [701.5,759.5,30.5,35],
  [997.5,759.5,30.5,35],
  [136.4,1082.1,30.5,35],
  [448.6,1075.2,30.5,35]
 ]},
 6:{enabled:true,files:["descent6-a"],sizes:[[1173,1341]],cells:[
  [149.1,71.8,31,35.6],
  [444.1,72.8,31,35.6],
  [738.7,74.1,31,35.6],
  [1034.8,77.5,31,35.6],
  [145.1,419,31,35.6],
  [434.1,421,31,35.6,[[382.4,418.7,408.8,377.3,426.1,377.3,421.5,391.1,411.1,399.1,405.4,409.5,403.1,427.9,397.4,432.4]]],
  [719.2,422.1,31,35.6],
  [1017,425.6,31,35.6],
  [145.2,745.7,31,35.6],
  [430,746.7,31,35.6],
  [715.2,747.7,31,35.6],
  [1005.7,748.9,31,35.6],
  [133.3,1072.1,31,35.6],
  [440,1069.8,31,35.6]
 ]},
 7:{enabled:true,files:["descent7-a"],sizes:[[1173,1341]],cells:[
  [141.1,72.3,28.5,32.7],
  [435.6,73.3,28.5,32.7],
  [729.1,73.3,28.5,32.7],
  [1027.8,73.3,28.5,32.7],
  [145.3,413.7,28.5,32.7],
  [435.6,413.7,28.5,32.7],
  [724.8,414.7,28.5,32.7],
  [1011.8,415.8,28.5,32.7],
  [137.5,744.5,28.5,32.7],
  [441.4,743.4,28.5,32.7],
  [729.1,746.6,28.5,32.7],
  [1017.8,748.7,28.5,32.7],
  [134.1,1078.4,28.5,32.7],
  [435.8,1078.4,28.5,32.7]
 ]}
};
// Registered profile studies. Each bank has separate head and glove measurements.
const east={
 "backhand":{enabled:true,files:["backhand2-a"],sizes:[[1173,1341]],cells:[
  [134.6,67.4,33.1,31.9],
  [431.9,69.4,33.1,31.9],
  [723.9,69.7,33.1,31.9],
  [1016.2,72.5,33.1,31.9],
  [133.6,408.7,33.1,31.9],
  [431.8,409.6,33.1,31.9],
  [728.8,410.6,33.1,31.9],
  [1021.9,415.4,33.1,31.9],
  [150.7,747.8,33.1,31.9],
  [449.6,747.9,33.1,31.9],
  [745.6,749.8,33.1,31.9],
  [1044,748.1,33.1,31.9],
  [155,1077.5,33.1,31.9],
  [441,1076.6,33.1,31.9]
 ]},
 "bow":{enabled:true,files:["bow2-a"],sizes:[[1173,1341]],cells:[
  [139.2,66.9,32.5,31.5],
  [427.3,67.1,32.5,31.5],
  [714,67.1,32.5,31.5],
  [1001.1,67,32.5,31.5],
  [133.7,402.8,32.5,31.5,[[135.7,431.3,139.6,424.4,147.5,422.5,154.4,425.4,154.4,434.3,142.6,445.1,119.9,447.1]]],
  [420.7,401.2,32.5,31.5,[[387.3,416.9,402,421.9,414.8,419.9,422.7,415,429.6,416,434.5,421.9,432.5,431.7,422.7,434.6,412.8,430.7,386.3,436.6]]],
  [711.6,401.6,32.5,31.5,[[676.2,415.4,695.9,418.3,705.7,417.3,709.6,415.4,717.5,418.3,721.4,422.3,721.4,429.1,715.5,434.1,705.7,434.1,698.8,431.1,673.2,436]]],
  [1002.9,401.2,32.5,31.5,[[965.5,412,984.2,416,994,413,1000.9,414,1005.9,419.9,1004.9,428.7,999,430.7,989.1,429.7,967.5,433.7]]],
  [133.2,739.1,32.5,31.5,[[94.8,748.9,111.6,752.9,119.4,749.9,128.3,749.9,135.2,755.8,135.2,763.7,130.2,767.6,118.4,766.6,93.9,768.6]]],
  [421.3,739.5,32.5,31.5,[[382.9,749.3,399.7,753.3,407.5,750.3,414.4,751.3,422.3,756.2,423.3,764.1,418.3,768,406.5,767,382,769]]],
  [711.6,740.3,32.5,31.5,[[674.2,756,687,757,694.9,753.1,701.8,755.1,709.6,759,710.6,764.9,705.7,770.8,693.9,771.8,684.1,769.8,674.2,770.8]]],
  [1002.5,741.3,32.5,31.5,[[965.1,762.9,978.9,762.9,992.7,762.9,999.5,764.9,1004.5,769.8,1003.5,779.7,969.1,785.6]]],
  [134.5,1075.1,32.5,31.5],
  [426.8,1075.3,32.5,31.5]
 ]},
 "cleave":{enabled:true,files:["cleave2-a"],sizes:[[1173,1341]],cells:[
  [133.6,67.6,34.5,33.2],
  [428.6,69,34.5,33.2],
  [723.9,70.4,34.5,33.2],
  [1012.9,72.1,34.5,33.2,[[983.8,106.4,995.2,98.1,1005.6,97.1,1013.9,99.2,1025.4,105.4,1029.5,120,983.8,122]]],
  [126.3,404.7,34.5,33.2,[[150.2,387,172.1,387,172.1,435.9,140.9,439,146.1,429.7,149.2,423.4],[95.1,443.2,103.4,433.8,113.8,428.6,123.2,428.6,133.6,430.7,140.9,428.6,145,430.7,154.4,445.3,98.2,450.5]]],
  [420.4,411.7,34.5,33.2,[[448.5,382.6,464.1,382.6,464.1,447.1,436,447.1,438.1,437.7,443.3,428.3],[394.4,454.4,402.7,441.9,413.1,434.6,421.4,433.6,430.8,433.6,438.1,430.4,443.3,433.6,443.3,453.3,391.3,461.6]]],
  [719.6,414,34.5,33.2,[[758.1,386.9,765.4,386.9,765.4,451.5,729,452.5,735.2,432.7,741.5,429.6,747.7,417.1],[696.7,456.7,706.1,442.1,715.4,435.9,729,434.8,737.3,430.6,744.6,433.8,746.7,458.7,692.5,461.9]]],
  [1024.4,420,34.5,33.2,[[1005.7,452.3,1026.5,442.9,1039,441.9,1048.3,436.6,1056.7,427.3,1072.3,416.9,1072.3,459.5,1006.7,462.7],[1002.5,463.7,1014,450.2,1022.3,443.9,1026.5,442.9,1040,441.9,1043.1,457.5,1031.7,465.8,999.4,467.9]]],
  [151.5,734.5,34.5,33.2],
  [447.6,735.8,34.5,33.2],
  [740.5,735.8,34.5,33.2],
  [1036.1,734,34.5,33.2],
  [143.5,1053.2,34.5,33.2],
  [430.6,1050.4,34.5,33.2]
 ]},
 "cross":{enabled:true,files:["cross2-a"],sizes:[[1173,1341]],cells:[
  [140.4,62.5,36.6,35.4],
  [430.8,63.6,36.6,35.4],
  [718.9,65.1,36.6,35.4],
  [1011.6,69,36.6,35.4],
  [129.9,400.6,36.6,35.4],
  [425.9,402.4,36.6,35.4],
  [715.4,405.8,36.6,35.4],
  [1008.5,408.8,36.6,35.4],
  [135.1,734,36.6,35.4,[[163.9,756.1,166.1,751.7,177.1,751.7,174.9,784.9,152.8,782.7]]],
  [429.4,733.8,36.6,35.4,[[453.7,758.1,458.2,751.5,464.8,750.4,472.5,760.4,468.1,783.6,444.9,782.5]]],
  [720.5,733.1,36.6,35.4,[[745.9,748.6,751.5,745.3,760.3,747.5,765.9,755.2,761.4,776.2,740.4,776.2]]],
  [1019.4,731.3,36.6,35.4,[[1058.1,755.6,1060.3,751.2,1065.9,753.4,1067,775.6,1051.5,775.6]]],
  [134.7,1060.9,36.6,35.4],
  [426.4,1060.6,36.6,35.4]
 ]},
 "crossbow":{enabled:true,files:["crossbow2-a"],sizes:[[1173,1341]],cells:[
  [133.2,66.5,33.1,31.9],
  [413.1,66.4,33.1,31.9],
  [694.4,66.4,33.1,31.9],
  [974.9,66.5,33.1,31.9],
  [134,402.9,33.1,31.9],
  [414.8,402.5,33.1,31.9],
  [694.9,402.1,33.1,31.9],
  [975.2,402,33.1,31.9,[[977.2,432,982.2,425,990.2,423,997.2,426,999.2,437.9,976.2,443.9]]],
  [135.4,737.8,33.1,31.9,[[129.4,764.8,133.4,758.8,138.4,756.8,146.4,757.8,150.4,762.8,149.4,774.7,129.4,777.7]]],
  [415.9,737.8,33.1,31.9,[[409.9,764.8,413.9,757.8,418.9,755.8,426.9,757.8,431.9,761.8,429.9,774.7,409.9,777.7]]],
  [696.2,737.5,33.1,31.9,[[696.2,761.5,701.2,755.5,707.2,756.5,715.2,761.5,714.2,772.4,693.2,777.4]]],
  [976.6,737.9,33.1,31.9,[[971.6,757.9,975.6,752.9,981.6,751.9,989.6,755.9,991.6,763.9,989.6,773.8,970.6,777.8]]],
  [137.2,1072.4,33.1,31.9,[[142.2,1105.3,146.2,1098.4,154.2,1097.4,161.2,1102.4,159.2,1110.3,140.2,1112.3]]],
  [417.4,1072.8,33.1,31.9]
 ]},
 "halfThrust":{enabled:true,files:["halfThrust2-a"],sizes:[[1173,1341]],cells:[
  [135.3,65.4,32.5,31.2],
  [427.3,68.3,32.5,31.2],
  [721,71.3,32.5,31.2],
  [1011.9,73.5,32.5,31.2],
  [130.4,408.2,32.5,31.2],
  [425.5,410,32.5,31.2],
  [724.5,413.7,32.5,31.2],
  [1022.7,418.8,32.5,31.2],
  [153.4,756.2,32.5,31.2],
  [446.2,760,32.5,31.2],
  [737.8,759.7,32.5,31.2],
  [1022.3,1093.6,32.5,31.2],
  [150.9,1081.3,32.5,31.2],
  [434.4,1076.7,32.5,31.2]
 ]},
 "heavySweep":{enabled:true,files:["heavySweep2-a"],sizes:[[1173,1341]],cells:[
  [132.2,69.9,36,34.7],
  [424.4,71.2,36,34.7],
  [717.1,74.1,36,34.7],
  [1007.4,75.4,36,34.7],
  [129.7,407.3,36,34.7],
  [422.7,407.9,36,34.7],
  [717.3,410.8,36,34.7],
  [1011,413.6,36,34.7],
  [136.3,739.7,36,34.7],
  [433.1,740,36,34.7],
  [726.8,738.7,36,34.7],
  [1017,736.9,36,34.7],
  [139.6,1069.3,36,34.7],
  [424.8,1067.7,36,34.7]
 ]},
 "lunge":{enabled:true,files:["lunge2-a"],sizes:[[1173,1341]],cells:[
  [131.8,66.6,32.5,31.4],
  [422.8,66.6,32.5,31.4],
  [723.7,68.6,32.5,31.4],
  [1017.7,73.1,32.5,31.4],
  [132.1,410.2,32.5,31.4],
  [425.4,411.1,32.5,31.4],
  [723.1,412.7,32.5,31.4],
  [1032.1,421.1,32.5,31.4],
  [155.7,760.6,32.5,31.4],
  [444.6,763.7,32.5,31.4],
  [738.8,764.5,32.5,31.4],
  [1038.3,761.5,32.5,31.4],
  [151.8,1086.4,32.5,31.4],
  [435.2,1077.7,32.5,31.4]
 ]},
 "polecut":{enabled:true,files:["polecut2-a"],sizes:[[1173,1341]],cells:[
  [141,71.2,32.3,31],
  [435.7,72.9,32.3,31],
  [728.2,74.7,32.3,31],
  [1019.6,76.7,32.3,31],
  [136.6,411.5,32.3,31,[[152.2,401.8,156.1,395.9,159.9,393,166.8,393,173.6,397.9,173.6,409.6,169.7,418.3,168.7,438.7,159.9,439.7,159,415.4,153.1,410.5]]],
  [428.9,412.2,32.3,31,[[440.6,402.5,444.5,396.6,450.3,392.7,456.1,393.7,462,397.6,462.9,406.4,461,417.1,460,439.4,453.2,442.4,448.4,419,442.5,410.3]]],
  [732.5,413.3,32.3,31],
  [1038.6,418.2,32.3,31],
  [157.2,755.6,32.3,31],
  [450.2,756.4,32.3,31],
  [745.1,756.2,32.3,31],
  [1040.6,753.8,32.3,31],
  [145.9,1081.7,32.3,31],
  [435.4,1076.4,32.3,31]
 ]},
 "short":{enabled:true,files:["short2-a"],sizes:[[1173,1341]],cells:[
  [141.1,67.1,32.3,31.1],
  [435.4,68.4,32.3,31.1],
  [727.2,71.3,32.3,31.1],
  [1020.6,72.4,32.3,31.1],
  [135.2,410,32.3,31.1,[[131.3,445.1,134.2,441.2,141,440.2,147.9,443.1,147.9,450.9,128.4,450.9]]],
  [433.9,410.6,32.3,31.1],
  [731.8,412,32.3,31.1],
  [1030.5,412.3,32.3,31.1],
  [143.7,746.1,32.3,31.1],
  [436.2,746.4,32.3,31.1],
  [732.4,747.2,32.3,31.1],
  [1032,746,32.3,31.1],
  [140.8,1077.6,32.3,31.1],
  [431.3,1077.2,32.3,31.1]
 ]},
 "spear":{enabled:true,files:["spear2-a"],sizes:[[1173,1341]],cells:[
  [143,70.2,32.4,31.2],
  [435.6,71.3,32.4,31.2],
  [729.7,72.6,32.4,31.2],
  [1017,76.9,32.4,31.2],
  [136.1,412.2,32.4,31.2],
  [428.2,414,32.4,31.2],
  [727.7,415.5,32.4,31.2],
  [1035.7,419.1,32.4,31.2],
  [155.5,757,32.4,31.2],
  [452.7,757.5,32.4,31.2],
  [742.7,757.5,32.4,31.2],
  [1037.1,757.3,32.4,31.2],
  [151,1080.3,32.4,31.2],
  [439.4,1075.1,32.4,31.2]
 ]},
 "stab":{enabled:true,files:["stab2-a"],sizes:[[1173,1341]],cells:[
  [134,68.2,33.2,32],
  [423.7,67,33.2,32],
  [716.4,70.2,33.2,32],
  [1004.8,74.1,33.2,32],
  [124.1,405,33.2,32],
  [416.6,408.2,33.2,32],
  [711,411.7,33.2,32],
  [1020,416.9,33.2,32],
  [146.5,750.8,33.2,32],
  [429.9,753.5,33.2,32],
  [726,753,33.2,32],
  [1029.3,746.1,33.2,32],
  [145.1,1073.7,33.2,32],
  [429.3,1069.5,33.2,32]
 ]},
 "sweep":{enabled:true,files:["sweep2-a"],sizes:[[1173,1341]],cells:[
  [144.9,66.7,32.5,31.4],
  [439.6,67.8,32.5,31.4],
  [733.1,73.2,32.5,31.4],
  [1024.6,74.6,32.5,31.4],
  [141.1,409.6,32.5,31.4],
  [437.3,411,32.5,31.4],
  [733.8,412.9,32.5,31.4],
  [1037.7,414.4,32.5,31.4],
  [150.5,748.2,32.5,31.4],
  [437.6,748.5,32.5,31.4],
  [733.3,748.7,32.5,31.4],
  [1039.3,746.8,32.5,31.4],
  [146.8,1073.5,32.5,31.4],
  [434.1,1071.8,32.5,31.4]
 ]},
 "throw":{enabled:true,files:["throw2-a"],sizes:[[1173,1341]],cells:[
  [142.5,66.5,33.5,32.2],
  [433.2,68.1,33.5,32.2],
  [721.4,72.6,33.5,32.2],
  [1011.5,72.3,33.5,32.2,[[1012.5,95.5,1014.5,88.5,1020.6,85.4,1026.7,88.5,1030.7,95.5,1027.7,105.6,1018.6,116.8,994.3,115.8]]],
  [135.1,411,33.5,32.2,[[100.7,423.1,102.8,417.1,109.8,414,117.9,414,122,419.1,123,427.2,127,452.4,107.8,452.4,105.8,436.3]]],
  [427.2,411.8,33.5,32.2,[[385.8,422.9,388.8,415.8,395.9,411.8,402.9,412.8,407,417.9,415.1,436.1,422.1,450.2,400.9,449.2,392.8,435]]],
  [726.3,413.4,33.5,32.2,[[696,422.5,699,414.4,705.1,410.4,713.2,412.4,716.2,419.5,717.2,427.5,718.2,451.8,699,452.8,702,434.6]]],
  [1027,416.1,33.5,32.2,[[1038.1,419.1,1042.2,412.1,1049.2,409,1057.3,412.1,1060.3,418.1,1055.3,431.3,1051.3,458.5,1036.1,458.5,1039.1,436.3]]],
  [166.9,735.4,33.5,32.2],
  [451.7,735.4,33.5,32.2],
  [738.7,736.2,33.5,32.2],
  [1033.2,738,33.5,32.2],
  [157.8,1072,33.5,32.2],
  [438,1070.7,33.5,32.2]
 ]},
 "thrust":{enabled:true,files:["thrust2-a"],sizes:[[1173,1341]],cells:[
  [141.3,61.9,35.3,34.1],
  [427.5,64,35.3,34.1],
  [720.4,67.9,35.3,34.1],
  [1001.4,72.1,35.3,34.1],
  [132.9,405.4,35.3,34.1],
  [424,407,35.3,34.1],
  [717,408.1,35.3,34.1],
  [1019,415.7,35.3,34.1],
  [151.4,738.8,35.3,34.1],
  [438.5,739.8,35.3,34.1],
  [724.4,741,35.3,34.1],
  [1021.2,738.4,35.3,34.1],
  [146.5,1063.8,35.3,34.1],
  [421.3,1061.8,35.3,34.1]
 ]},
 "channel":{enabled:true,files:["channel2-a"],sizes:[[1175,1339]],cells:[
  [138.2,69.4,33.8,32.5],
  [431.4,69.9,33.8,32.5],
  [725.2,69.8,33.8,32.5],
  [1018.1,70,33.8,32.5],
  [138,404.9,33.8,32.5],
  [430.9,405.2,33.8,32.5],
  [725.8,405.1,33.8,32.5],
  [1017.8,405.9,33.8,32.5],
  [136.2,739.1,33.8,32.5],
  [429.6,738.7,33.8,32.5],
  [725.6,739.1,33.8,32.5],
  [1018.9,739.3,33.8,32.5],
  [137.5,1075.1,33.8,32.5],
  [431.6,1075.2,33.8,32.5]
 ]},
 "wand":{enabled:true,files:["wand2-a"],sizes:[[1173,1341]],cells:[
  [128.8,66.4,33.8,32.5],
  [419.3,66.5,33.8,32.5],
  [708.9,69.2,33.8,32.5],
  [1004.9,71.5,33.8,32.5],
  [123.9,405.4,33.8,32.5],
  [420.7,405.1,33.8,32.5],
  [713.1,407.2,33.8,32.5],
  [1012.3,410.6,33.8,32.5],
  [133.6,733.8,33.8,32.5],
  [419.6,733.9,33.8,32.5],
  [713.1,735.2,33.8,32.5],
  [1014.7,734.8,33.8,32.5],
  [132.3,1071.6,33.8,32.5],
  [424,1071.2,33.8,32.5]
 ]},
 "book":{enabled:true,files:["book2-a"],sizes:[[1173,1341]],cells:[
  [146.7,69.7,32,30.9],
  [440.3,69.8,32,30.9],
  [733.8,69.6,32,30.9],
  [1025.8,69.2,32,30.9],
  [147,404.7,32,30.9],
  [440.8,404.6,32,30.9],
  [735.1,404.5,32,30.9],
  [1027,404.8,32,30.9],
  [148,739.8,32,30.9],
  [440.6,739.7,32,30.9],
  [734.9,739.8,32,30.9],
  [1028.3,739.9,32,30.9],
  [148.5,1075.3,32,30.9],
  [441.5,1075.5,32,30.9]
 ]},
 "spell":{enabled:true,files:["rspell2-a"],sizes:[[1173,1341]],cells:[
  [134.4,67.4,34.3,33],
  [409.5,67.1,34.3,33],
  [701.3,67.1,34.3,33],
  [995.5,67.4,34.3,33],
  [126.1,400.1,34.3,33,[[148.1,412.1,150.1,405.1,152.1,403.1,152.1,400.1,156.1,400.1,157.1,403.1,156.1,411.1,161.1,412.1,167.1,406.1,179.1,393.1,183.1,393.1,185.1,450.1,133.1,451.1,145.1,430.1,147.1,422.1]]],
  [409.3,400.2,34.3,33,[[417.3,431.2,422.3,424.2,426.3,422.2,430.3,419.2,434.3,413.2,438.3,406.2,442.3,395.2,441.3,373.2,463.3,372.2,467.3,450.2,419.3,450.2]]],
  [700.3,399.2,34.3,33,[[715.3,420.2,720.3,414.2,723.3,413.1,727.3,407.2,732.3,397.2,739.3,379.2,755.3,380.2,759.3,438.2,728.3,440.2,717.3,428.2]]],
  [1007.9,407.6,34.3,33],
  [127.3,727.8,34.3,33],
  [410.9,727.3,34.3,33],
  [698.8,727.9,34.3,33],
  [996.4,727.4,34.3,33],
  [131.6,1052.9,34.3,33],
  [410.8,1052.3,34.3,33]
 ]},
 "orb":{enabled:true,files:["orb2-a"],sizes:[[1173,1341]],cells:[
  [150,68.2,33.3,32.1],
  [439.3,68.4,33.3,32.1],
  [734.7,68.4,33.3,32.1],
  [1025.6,68.5,33.3,32.1],
  [150.6,403.3,33.3,32.1],
  [440,402.9,33.3,32.1],
  [735.5,403.2,33.3,32.1],
  [1025.5,403,33.3,32.1],
  [149.6,738.4,33.3,32.1],
  [438.2,738.6,33.3,32.1],
  [734.2,738.4,33.3,32.1],
  [1026,738.7,33.3,32.1],
  [150.4,1074.4,33.3,32.1],
  [440.9,1074.2,33.3,32.1]
 ]},
 "block":{enabled:true,files:["block2-a"],sizes:[[1173,1341]],cells:[
  [149.2,68.4,33.1,31.9],
  [441.9,69.4,33.1,31.9],
  [735.5,74.2,33.1,31.9],
  [1026.9,79.5,33.1,31.9],
  [148.9,418.5,33.1,31.9],
  [443.7,420.2,33.1,31.9],
  [737.6,419.8,33.1,31.9],
  [1032.5,421.1,33.1,31.9],
  [156.2,751.3,33.1,31.9],
  [445.2,748.4,33.1,31.9],
  [738.7,749.4,33.1,31.9],
  [1033.3,751,33.1,31.9],
  [152.9,1078,33.1,31.9],
  [444.4,1078.3,33.1,31.9]
 ]},
 "jab":{enabled:true,files:["jab2-a"],sizes:[[1173,1341]],cells:[
  [136.9,63.7,36.2,34.9,[[168.6,60.4,188.3,60.4,186.1,110.7,116.1,115.1,122.7,100.9,132.5,94.3,141.3,92.1,152.2,91,162,94.3,165.3,76.8,168.6,73.5]]],
  [420.5,62.7,36.2,34.9,[[452.2,59.4,471.9,59.4,469.7,109.7,399.7,114.1,406.3,99.9,416.1,93.3,424.9,91.1,435.8,90,445.6,93.3,448.9,75.8,452.2,72.5]]],
  [713.8,64.4,36.2,34.9,[[745.5,61.1,765.2,61.1,763,111.4,693,115.8,699.6,101.6,709.4,95,718.2,92.8,729.1,91.7,738.9,95,742.2,77.5,745.5,74.2]]],
  [1005.9,65,36.2,34.9,[[1037.6,61.7,1057.3,61.7,1055.1,112,985.1,116.4,991.7,102.2,1001.5,95.6,1010.3,93.4,1021.2,92.3,1031,95.6,1034.3,78.1,1037.6,74.8]]],
  [132,399.1,36.2,34.9,[[163.7,395.8,183.4,395.8,181.2,446.1,111.2,450.5,117.8,436.3,127.6,429.7,136.4,427.5,147.3,426.4,157.1,429.7,160.4,412.2,163.7,408.9]]],
  [428.8,398.5,36.2,34.9,[[460.5,395.2,480.2,395.2,478,445.5,408,449.9,414.6,435.7,424.4,429.1,433.2,426.9,444.1,425.8,453.9,429.1,457.2,411.6,460.5,408.3]]],
  [715.1,400.2,36.2,34.9,[[746.8,400.2,765.4,399.1,764.3,453.8,705.3,453.8,709.6,435.2,719.5,428.6,729.3,426.4,739.1,428.6,742.4,425.3,743.5,413.3,746.8,410]]],
  [1016.5,399.4,36.2,34.9,[[1048.2,399.4,1066.8,399.4,1066.8,442,1001.2,443.1,1008.8,433.3,1023.1,426.7,1030.7,425.6,1042.7,426.7,1046,411.4,1048.2,408.1]]],
  [129.5,727.7,36.2,34.9,[[159,726.6,177.6,726.6,177.6,774.7,113.1,774.7,119.7,761.6,132.8,752.8,142.6,750.7,153.5,750.7,156.8,739.7,161.2,737.5]]],
  [424.7,727.2,36.2,34.9,[[454.2,726.1,472.8,726.1,472.8,774.2,408.3,774.2,414.9,761.1,429.1,752.3,438.9,750.2,449.8,750.2,453.1,739.2,456.4,737]]],
  [712.6,726.2,36.2,34.9,[[743.2,724,760.7,725.1,760.7,773.2,696.2,773.2,706,761.2,717,753.5,730.1,751.3,738.8,753.5,741,738.2,744.3,736]]],
  [1019,726.1,36.2,34.9,[[1050.7,722.8,1070.4,722.8,1068.2,773.1,998.2,777.5,1004.8,763.3,1014.6,756.7,1023.4,754.5,1034.3,753.4,1044.1,756.7,1047.4,739.2,1050.7,735.9]]],
  [134.1,1054,36.2,34.9,[[165.8,1050.7,185.5,1050.7,183.3,1101,113.3,1105.4,119.9,1091.2,129.7,1084.6,138.5,1082.4,149.4,1081.3,159.2,1084.6,162.5,1067.1,165.8,1063.8]]],
  [424.7,1053.9,36.2,34.9,[[456.4,1050.6,476.1,1050.6,473.9,1100.9,403.9,1105.3,410.5,1091.1,420.3,1084.5,429.1,1082.3,440,1081.2,449.8,1084.5,453.1,1067,456.4,1063.7]]]
 ]},
 "fish":{enabled:true,files:["fish2-a"],sizes:[[1173,1341]],cells:[
  [131.3,62.2,35.2,34],
  [426.9,63.9,35.2,34],
  [720.9,64.9,35.2,34],
  [1020,66.7,35.2,34],
  [128,405.2,35.2,34,[[163,393.5,180,389.3,179,443.4,141.8,442.4,153.5,427.5,157.7,413.7]]],
  [420,405.8,35.2,34,[[443.4,376.1,469.9,377.1,469.9,449.3,425.3,449.3,432.7,432.3,438.1,427,439.1,418.5,442.3,409]]],
  [706.6,408.2,35.2,34,[[730,378.5,756.5,379.5,756.5,451.7,711.9,451.7,719.3,432.6,724.7,427.3,725.7,419.9,728.9,411.4]]],
  [1013,410.5,35.2,34,[[1052.3,399.9,1062.9,395.6,1062.9,453,1023.6,454,1031.1,436,1039.5,430.7,1042.7,417.9]]],
  [140.9,734.2,35.2,34,[[183.4,723.6,195.1,718.3,190.8,776.7,151.5,777.7,161.1,759.7,168.5,752.3,174.9,739.5]]],
  [429.8,732,35.2,34],
  [716,732,35.2,34],
  [1018.1,730.6,35.2,34],
  [135.4,1060.6,35.2,34],
  [415.5,1061.5,35.2,34]
 ]},
 "hoe":{enabled:true,files:["hoe2-a"],sizes:[[1173,1341]],cells:[
  [134.9,66.2,34.4,33.1],
  [428.4,67.5,34.4,33.1],
  [720,70.1,34.4,33.1],
  [1016,71.1,34.4,33.1],
  [132.7,407.8,34.4,33.1],
  [429.1,408.4,34.4,33.1],
  [721.4,411.2,34.4,33.1],
  [1020,414.3,34.4,33.1],
  [152.7,734.5,34.4,33.1],
  [457.6,736.9,34.4,33.1],
  [747.8,737.9,34.4,33.1],
  [1041.3,737.8,34.4,33.1],
  [144.9,1065.3,34.4,33.1],
  [433.6,1065.2,34.4,33.1]
 ]},
 "offer":{enabled:true,files:["offer2-a"],sizes:[[1173,1341]],cells:[
  [133.9,64.8,34.6,33.4],
  [431.2,67,34.6,33.4],
  [731.5,70.2,34.6,33.4],
  [1029.1,74.8,34.6,33.4],
  [134.5,407.5,34.6,33.4],
  [429.4,414.6,34.6,33.4],
  [724.6,419.6,34.6,33.4],
  [1025.2,422.1,34.6,33.4],
  [131.8,738.2,34.6,33.4],
  [427.2,738.5,34.6,33.4],
  [720.2,742.7,34.6,33.4],
  [1018.4,741.7,34.6,33.4],
  [133.5,1052.3,34.6,33.4],
  [431.8,1051.5,34.6,33.4]
 ]}
};
// Long hair uses a polygon relative to the crown anchor. Metal above
// the hair retains priority through the foreground polygons in cell[4].
const locks={
 profile:[-60,-9,16,-15,34,9,25,30,4,31,-16,45,-25,65,-31,81,-59,85,-65,75],
 behind:[-47,-17,16,-10,31,19,22,31,-7,40,-27,63,-41,83,-63,78,-64,60,-58,34],
 north:[-36,-17,38,-17,44,29,34,64,16,81,-13,87,-34,77,-41,46],
 south:[-62,38,-29,-17,29,-17,64,37,50,52,26,71,9,56,-9,56,-25,68,-49,57],
 northEast:[-60,-9,20,-18,32,0,29,28,8,37,-15,63,-38,83,-60,76,-69,50],
 southEast:[-57,-7,24,-18,44,19,35,40,13,47,1,38,-17,46,-36,71,-58,68,-73,46],
 northWest:[60,-9,-20,-18,-32,0,-29,28,-8,37,15,63,38,83,60,76,69,50],
 west:[60,-9,-16,-15,-34,9,-25,30,-4,31,16,45,25,65,31,81,59,85,65,75],
 southWest:[57,-7,-24,-18,-44,19,-35,40,-13,47,-1,38,17,46,36,71,58,68,73,46]
};
const women={
 descent2:{enabled:true,files:["wdescent2-a"],sizes:[[1173,1341]],cells:[
  [138,73,26,26,[],locks.profile],
  [434,76,26,26,[],locks.profile],
  [722,83,26,26,[[711,99,715,95,720,92,726,93,733,96,734,106,735,122,736,134,713,134,713,113],[673,114,693,105,701,103,708,104,712,107,713,120,697,132,677,126]],[-50,-8,-6,-9,14,19,15,24,-50,27]],
  [1016,85,26,26,[[998,83,1004,75,1016,75,1025,79,1027,85,1024,98,1028,134,1001,133,1006,108,1005,97,999,92],[968,110,977,103,987,100,993,102,1000,106,1005,111,1001,137,969,134]],[-42,-8,5,-9,10,24,-14,27,-24,20,-30,18,-45,27]],
  [138,419,26,26,[[87,382,117,382,122,392,127,399,142,415,149,420,156,425,156,435,152,443,141,448,121,449,114,445,99,444,78,442,81,419,99,419,110,420,115,422,120,424,112,408,94,394]],[-20,-22,1,-28,24,-11,16,21,3,25,-14,13,-34,9]],
  [437,421,26,26,[[419,385,449,385,461,408,474,441,476,460,468,472,445,473,422,470,390,473,386,451,403,439,412,434,422,433,430,436,438,439,447,438,444,423,442,411]],[-42,11,-20,-16,0,-26,4,16,2,24,-17,14,-35,17]],
  [740,423,26,26,[],locks.profile],
  [1034,427,26,26,[],locks.profile],
  [150,740,26,26,[],locks.behind],
  [446,741,26,26,[],locks.behind],
  [748,744,26,26,[],locks.behind],
  [1059,742,26,26,[],locks.behind],
  [154,1053,26,26,[],locks.behind],
  [435,1049,26,26,[],locks.profile]
 ]},
 descent0:{enabled:true,files:["rwdescent0-a"],sizes:[[1173,1341]],cells:[
  [137,61,26,26,[],locks.north],
  [435,61,26,26,[],locks.north],
  [733,68,26,26,[],locks.north],
  [1026,72,26,26,[],locks.north],
  [142,409,26,26,[],locks.north],
  [439,406,26,26,[],locks.north],
  [735,406,26,26,[],locks.north],
  [1037,407,26,26,[],locks.north],
  [153,731,26,26,[],locks.north],
  [447,733,26,26,[],locks.north],
  [741,735,26,26,[],locks.north],
  [1035,736,26,26,[],locks.north],
  [147,1062,26,26,[],locks.north],
  [439,1063,26,26,[],locks.north]
 ]},
 descent1:{enabled:true,files:["wdescent1-a"],sizes:[[1173,1341]],cells:[
  [148,66,26,26,[],locks.northEast],
  [445,65,26,26,[],locks.northEast],
  [740,68,26,26,[],locks.northEast],
  [1033,67,26,26,[],locks.northEast],
  [147,407,26,26,[[112,439,123,421,135,417,146,417,149,422,165,416,169,409,161,395,151,383,165,375,190,405,200,423,180,440,139,455]],locks.northEast],
  [452,405,26,26,[[440,439,443,424,450,419,460,415,473,416,481,420,491,419,483,389,472,383,475,371,502,374,516,432,489,460,444,460]],locks.northEast],
  [743,403,26,26,[],locks.northEast],
  [1042,407,26,26,[],locks.northEast],
  [166,725,26,26,[],locks.northEast],
  [471,724,26,26,[],locks.northEast],
  [762,727,26,26,[],locks.northEast],
  [1055,728,26,26,[],locks.northEast],
  [165,1055,26,26,[],locks.northEast],
  [447,1048,26,26,[],locks.northEast]
 ]},
 descent3:{enabled:true,files:["wdescent3-a"],sizes:[[1173,1341]],cells:[
  [142,76,26,26,[],locks.southEast],
  [438,77,26,26,[],locks.southEast],
  [725,80,26,26,[],locks.southEast],
  [1016,85,26,26,[[968,73,983,69,991,75,993,84,995,95,1001,119,974,129]],locks.southEast],
  [140,420,26,26,[[84,393,103,392,122,420,122,438,104,464,81,439]],locks.southEast],
  [442,425,26,26,[[386,398,408,397,426,437,426,449,412,470,383,466]],locks.southEast],
  [736,429,26,26,[[726,427,732,421,740,421,748,425,748,436,744,443,738,475,713,473,725,447]],locks.southEast],
  [1038,438,26,26,[],locks.southEast],
  [151,743,26,26,[],locks.southEast],
  [439,746,26,26,[],locks.southEast],
  [731,748,26,26,[],locks.southEast],
  [1040,750,26,26,[],locks.southEast],
  [153,1061,26,26,[],locks.southEast],
  [442,1052,26,26,[],locks.southEast]
 ]},
 descent4:{enabled:true,files:["rwdescent4-a"],sizes:[[1173,1341]],cells:[
  [145,78,18,33,[],locks.south],
  [443,78,18,33,[],locks.south],
  [738,82,18,33,[],locks.south],
  [1032,84,18,33,[],locks.south],
  [148,419,18,33,[],locks.south],
  [441,426,18,33,[],locks.south],
  [737,433,18,33,[],locks.south],
  [1022,439,18,33,[],locks.south],
  [140,743,18,33,[[93,777,113,765,122,765,130,769,144,774,152,799,102,806]],locks.south],
  [433,744,18,33,[[386,778,406,766,415,766,423,770,437,775,445,800,395,807]],locks.south],
  [726,747,18,33,[[679,781,699,769,708,769,716,773,730,778,738,803,688,810]],locks.south],
  [1023,747,18,33,[[976,781,996,769,1005,769,1013,773,1027,778,1035,803,985,810]],locks.south],
  [141,1060,18,33,[[94,1094,114,1082,123,1082,131,1086,145,1091,153,1116,103,1123]],locks.south],
  [442,1056,18,33,[],locks.south]
 ]},
 descent5:{enabled:true,files:["wdescent5-a"],sizes:[[1173,1341]],cells:[
  [150,88,26,26,[],locks.southWest],
  [445,88,26,26,[],locks.southWest],
  [742,88,26,26,[],locks.southWest],
  [1033,93,26,26,[],locks.southWest],
  [150,430,26,26,[],locks.southWest],
  [434,435,26,26,[],locks.southWest],
  [727,438,26,26,[],locks.southWest],
  [1019,443,26,26,[],locks.southWest],
  [131,754,26,26,[],locks.southWest],
  [408,755,26,26,[],locks.southWest],
  [699,757,26,26,[],locks.southWest],
  [995,759,26,26,[],locks.southWest],
  [132,1071,26,26,[],locks.southWest],
  [442,1061,26,26,[],locks.southWest]
 ]},
 descent6:{enabled:true,files:["wdescent6-a"],sizes:[[1173,1341]],cells:[
  [145,88,26,26,[],locks.west],
  [439,89,26,26,[],locks.west],
  [737,91,26,26,[],locks.west],
  [1030,96,26,26,[],locks.west],
  [148,433,26,26,[],locks.west],
  [430,435,26,26,[[392,404,411,398,426,397,426,411,412,415,410,423,409,438,402,437,398,427]],locks.west],
  [716,435,26,26,[],locks.west],
  [1013,436,26,26,[],locks.west],
  [137,776,26,26,[],locks.west],
  [427,776,26,26,[],locks.west],
  [709,779,26,26,[],locks.west],
  [992,780,26,26,[],locks.west],
  [131,1099,26,26,[],locks.west],
  [441,1095,26,26,[],locks.west]
 ]},
 descent7:{enabled:true,files:["wdescent7-a"],sizes:[[1173,1341]],cells:[
  [134,79,26,26,[],locks.northWest],
  [434,78,26,26,[],locks.northWest],
  [731,82,26,26,[],locks.northWest],
  [1025,86,26,26,[],locks.northWest],
  [141,427,26,26,[],locks.northWest],
  [429,424,26,26,[],locks.northWest],
  [724,426,26,26,[[708,383,756,383,751,431,744,414,735,404,724,402,713,398]],locks.northWest],
  [1012,424,26,26,[[970,379,999,378,1004,401,999,405,993,411,993,431,983,418]],locks.northWest],
  [131,749,26,26,[[84,738,108,749,112,763,116,773,116,784,88,795,76,768]],locks.northWest],
  [435,748,26,26,[],locks.northWest],
  [723,748,26,26,[],locks.northWest],
  [1016,749,26,26,[],locks.northWest],
  [126,1085,26,26,[],locks.northWest],
  [430,1082,26,26,[],locks.northWest]
 ]},
 short2:{enabled:true,files:["wshort2-a"],sizes:[[1173,1341]],cells:[
  [138,69,25,23,[],locks.profile],
  [438,73,25,23,[],locks.profile],
  [727,76,25,23,[],locks.profile],
  [1022,82,25,23,[],locks.profile],
  [137,410,25,23,[],locks.profile],
  [437,415,25,23,[],locks.profile],
  [729,422,25,23,[],locks.profile],
  [1033,424,25,23,[],locks.profile],
  [153,735,25,23,[],locks.profile],
  [440,735,25,23,[],locks.profile],
  [729,736,25,23,[],locks.profile],
  [1032,736,25,23,[],locks.profile],
  [146,1061,25,23,[],locks.profile],
  [442,1061,25,23,[],locks.profile]
 ]},
 sweep2:{enabled:true,files:["wsweep2-a"],sizes:[[1173,1341]],cells:[
  [147,78,25,23,[],locks.profile],
  [441,82,25,23,[],locks.profile],
  [726,84,25,23,[],locks.profile],
  [1023,84,25,23,[],locks.profile],
  [138,420,25,23,[],locks.profile],
  [440,425,25,23,[],locks.profile],
  [737,428,25,23,[],locks.profile],
  [1039,427,25,23,[],locks.profile],
  [151,757,25,23,[],locks.profile],
  [448,757,25,23,[],locks.profile],
  [739,757,25,23,[],locks.profile],
  [1045,757,25,23,[],locks.profile],
  [142,1089,25,23,[],locks.profile],
  [439,1089,25,23,[],locks.profile]
 ]},
 backhand2:{enabled:true,files:["wbackhand2-a"],sizes:[[1173,1341]],cells:[
  [134,69,25,23,[],locks.profile],
  [434,70,25,23,[],locks.profile],
  [722,75,25,23,[],locks.profile],
  [1017,76,25,23,[],locks.profile],
  [134,401,25,23,[],locks.profile],
  [436,402,25,23,[],locks.profile],
  [727,411,25,23,[],locks.profile],
  [1026,416,25,23,[],locks.profile],
  [151,733,25,23,[],locks.profile],
  [451,733,25,23,[],locks.profile],
  [739,734,25,23,[],locks.profile],
  [1043,731,25,23,[],locks.profile],
  [145,1055,25,23,[],locks.profile],
  [438,1055,25,23,[],locks.profile]
 ]},
 lunge2:{enabled:true,files:["wlunge2-a"],sizes:[[1173,1341]],cells:[
  [138,82,25,23,[],locks.profile],
  [432,83,25,23,[],locks.profile],
  [723,88,25,23,[],locks.profile],
  [1017,91,25,23,[],locks.profile],
  [139,427,25,23,[],locks.profile],
  [431,429,25,23,[],locks.profile],
  [725,433,25,23,[],locks.profile],
  [1033,438,25,23,[],locks.profile],
  [156,750,25,23,[],locks.profile],
  [449,752,25,23,[],locks.profile],
  [745,752,25,23,[],locks.profile],
  [1045,751,25,23,[],locks.profile],
  [154,1073,25,23,[],locks.profile],
  [435,1063,25,23,[],locks.profile]
 ]},
 stab2:{enabled:true,files:["wstab2-a"],sizes:[[1173,1341]],cells:[
  [142,71,25,23,[],locks.profile],
  [434,71,25,23,[],locks.profile],
  [727,80,25,23,[],locks.profile],
  [1017,82,25,23,[],locks.profile],
  [135,420,25,23,[],locks.profile],
  [435,423,25,23,[],locks.profile],
  [729,425,25,23,[],locks.profile],
  [1034,432,25,23,[],locks.profile],
  [151,745,25,23,[],locks.profile],
  [445,745,25,23,[],locks.profile],
  [735,745,25,23,[],locks.profile],
  [1038,743,25,23,[],locks.profile],
  [159,1068,25,23,[],locks.profile],
  [443,1066,25,23,[],locks.profile]
 ]},
 thrust2:{enabled:true,files:["wthrust2-a"],sizes:[[1173,1341]],cells:[
  [140,71,25,23,[],locks.profile],
  [435,76,25,23,[],locks.profile],
  [728,80,25,23,[],locks.profile],
  [1020,85,25,23,[],locks.profile],
  [134,418,25,23,[],locks.profile],
  [436,424,25,23,[],locks.profile],
  [738,428,25,23,[],locks.profile],
  [1042,429,25,23,[],locks.profile],
  [162,744,25,23,[],locks.profile],
  [448,744,25,23,[],locks.profile],
  [743,748,25,23,[],locks.profile],
  [1035,746,25,23,[],locks.profile],
  [149,1063,25,23,[],locks.profile],
  [437,1060,25,23,[],locks.profile]
 ]},
 cleave2:{enabled:true,files:["wcleave2-a"],sizes:[[1173,1341]],cells:[
  [139,70,25,23,[],locks.profile],
  [435,71,25,23,[],locks.profile],
  [729,72,25,23,[],locks.profile],
  [1020,75,25,23,[],locks.profile],
  [129,416,25,23,[[149,379,189,379,194,457,138,456,136,442,145,435,147,427,150,426]],locks.profile],
  [428,418,25,23,[[448,382,490,382,494,453,429,456,429,443,438,438,446,430,448,427]],locks.profile],
  [724,419,25,23,[[749,382,784,382,787,454,723,454,725,441,734,436,741,431,745,427,747,419]],locks.profile],
  [1037,420,25,23,[[1080,412,1101,412,1104,457,1048,458,1053,444,1058,441,1062,433,1067,431]],locks.profile],
  [158,736,25,23,[],locks.profile],
  [456,735,25,23,[],locks.profile],
  [744,735,25,23,[],locks.profile],
  [1048,734,25,23,[],locks.profile],
  [147,1054,25,23,[],locks.profile],
  [439,1049,25,23,[],locks.profile]
 ]},
 halfThrust2:{enabled:true,files:["whalfThrust2-a"],sizes:[[1173,1341]],cells:[
  [141,75,25,23,[],locks.profile],
  [434,80,25,23,[],locks.profile],
  [726,85,25,23,[],locks.profile],
  [1021,87,25,23,[],locks.profile],
  [138,424,25,23,[],locks.profile],
  [432,426,25,23,[],locks.profile],
  [728,430,25,23,[],locks.profile],
  [1038,433,25,23,[],locks.profile],
  [156,743,25,23,[],locks.profile],
  [447,746,25,23,[],locks.profile],
  [742,746,25,23,[],locks.profile],
  [1041,743,25,23,[],locks.profile],
  [150,1069,25,23,[],locks.profile],
  [441,1063,25,23,[],locks.profile]
 ]},
 heavySweep2:{enabled:true,files:["wheavySweep2-a"],sizes:[[1173,1341]],cells:[
  [129,71,25,23,[],locks.profile],
  [430,72,25,23,[],locks.profile],
  [725,75,25,23,[],locks.profile],
  [1022,82,25,23,[],locks.profile],
  [133,408,25,23,[],locks.profile],
  [432,408,25,23,[],locks.profile],
  [729,414,25,23,[],locks.profile],
  [1032,418,25,23,[],locks.profile],
  [153,735,25,23,[],locks.profile],
  [445,736,25,23,[],locks.profile],
  [744,736,25,23,[],locks.profile],
  [1050,737,25,23,[],locks.profile],
  [146,1062,25,23,[],locks.profile],
  [437,1060,25,23,[],locks.profile]
 ]},
 polecut2:{enabled:true,files:["wpolecut2-a"],sizes:[[1173,1341]],cells:[
  [143,82,25,23,[],locks.profile],
  [438,84,25,23,[],locks.profile],
  [728,85,25,23,[],locks.profile],
  [1022,87,25,23,[],locks.profile],
  [138,424,25,23,[[157,414,160,409,166,408,173,410,177,414,178,425,195,450,192,465,171,463,167,437,165,430,158,426]],locks.profile],
  [433,426,25,23,[[443,414,448,409,457,408,462,411,465,416,465,426,478,450,475,464,456,457,454,437,450,430,444,426]],locks.profile],
  [732,428,25,23,[],locks.profile],
  [1041,431,25,23,[],locks.profile],
  [159,745,25,23,[],locks.profile],
  [451,746,25,23,[],locks.profile],
  [744,748,25,23,[],locks.profile],
  [1041,747,25,23,[],locks.profile],
  [150,1064,25,23,[],locks.profile],
  [439,1064,25,23,[],locks.profile]
 ]},
 spear2:{enabled:true,files:["wspear2-a"],sizes:[[1173,1341]],cells:[
  [140,75,25,23,[],locks.profile],
  [437,76,25,23,[],locks.profile],
  [731,80,25,23,[],locks.profile],
  [1023,85,25,23,[],locks.profile],
  [139,425,25,23,[],locks.profile],
  [436,426,25,23,[],locks.profile],
  [735,430,25,23,[],locks.profile],
  [1044,435,25,23,[],locks.profile],
  [157,745,25,23,[],locks.profile],
  [454,745,25,23,[],locks.profile],
  [746,747,25,23,[],locks.profile],
  [1049,744,25,23,[],locks.profile],
  [150,1064,25,23,[],locks.profile],
  [438,1062,25,23,[],locks.profile]
 ]},
 bow2:{enabled:true,files:["wbow2-a"],sizes:[[1173,1341]],cells:[
  [143,79,25,23,[],locks.profile],
  [430,79,25,23,[],locks.profile],
  [721,80,25,23,[],locks.profile],
  [1017,80,25,23,[[1029,114,1033,109,1039,110,1043,117,1040,131,1025,133]],locks.profile],
  [136,418,25,23,[[132,465,144,450,145,445,153,443,159,448,158,457,146,474,123,479]],locks.profile],
  [425,419,25,23,[[386,449,393,442,409,438,417,435,425,437,429,442,426,449,413,453,392,466,372,466]],locks.profile],
  [719,419,25,23,[[669,433,674,426,684,428,701,429,709,427,716,428,720,435,716,443,697,443,670,451]],locks.profile],
  [1013,419,25,23,[[960,432,967,424,976,424,986,429,1002,429,1010,427,1016,430,1016,438,1012,443,1002,442,984,442,966,452]],locks.profile],
  [135,747,25,23,[[71,758,81,752,87,752,102,757,120,756,125,755,131,760,131,767,126,771,113,770,84,773,75,782]],locks.profile],
  [428,747,25,23,[[364,759,375,752,384,754,400,757,419,759,425,763,426,771,419,775,411,774,392,770,366,783]],locks.profile],
  [717,747,25,23,[[652,763,664,757,675,760,697,761,704,758,712,761,713,768,710,774,698,776,672,775,654,782]],locks.profile],
  [1013,747,25,23,[[949,767,959,768,987,768,998,764,1006,766,1010,772,1007,778,993,782,962,785,950,792]],locks.profile],
  [137,1087,25,23,[],locks.profile],
  [434,1086,25,23,[],locks.profile]
 ]},
 channel2:{enabled:true,files:["wchannel2-a"],sizes:[[1173,1341]],cells:[
  [138,71,25,23,[],locks.profile],
  [436,72,25,23,[],locks.profile],
  [732,73,25,23,[],locks.profile],
  [1032,74,25,23,[],locks.profile],
  [141,408,25,23,[],locks.profile],
  [440,409,25,23,[],locks.profile],
  [735,410,25,23,[],locks.profile],
  [1037,410,25,23,[],locks.profile],
  [142,740,25,23,[],locks.profile],
  [436,740,25,23,[],locks.profile],
  [729,740,25,23,[],locks.profile],
  [1030,740,25,23,[],locks.profile],
  [141,1069,25,23,[],locks.profile],
  [440,1069,25,23,[],locks.profile]
 ]},
 crossbow2:{enabled:true,files:["wcrossbow2-a"],sizes:[[1173,1341]],cells:[
  [136,82,25,23,[],locks.profile],
  [433,82,25,23,[],locks.profile],
  [719,82,25,23,[],locks.profile],
  [1012,82,25,23,[],locks.profile],
  [138,420,25,23,[],locks.profile],
  [433,421,25,23,[[438,452,443,447,450,448,455,454,455,463,447,482,423,479,439,464]],locks.profile],
  [722,421,25,23,[[720,449,725,444,732,445,737,451,737,460,729,479,705,476,721,461]],locks.profile],
  [1019,421,25,23,[[1021,450,1026,445,1033,446,1038,452,1038,461,1030,480,1006,477,1022,462]],locks.profile],
  [141,755,25,23,[[145,785,150,780,157,781,162,787,162,796,154,815,130,812,146,797]],locks.profile],
  [436,756,25,23,[[439,787,444,782,451,783,456,789,456,798,448,817,424,814,440,799]],locks.profile],
  [725,755,25,23,[[730,784,735,779,742,780,747,786,747,795,739,814,715,811,731,796]],locks.profile],
  [1020,756,25,23,[[1025,784,1030,779,1037,780,1042,786,1042,795,1034,814,1010,811,1026,796]],locks.profile],
  [140,1092,25,23,[[147,1127,152,1122,159,1123,164,1129,164,1138,156,1157,132,1154,148,1139]],locks.profile],
  [435,1092,25,23,[],locks.profile]
 ]},
 throw2:{enabled:true,files:["wthrow2-a"],sizes:[[1173,1341]],cells:[
  [137,69,25,23,[],locks.profile],
  [431,71,25,23,[],locks.profile],
  [722,72,25,23,[[741,110,747,100,756,96,765,101,770,116,747,125,736,133]],locks.profile],
  [1011,75,25,23,[[992,112,1001,98,1009,95,1016,96,1021,101,1021,110,1014,124,995,146,970,142]],locks.profile],
  [140,405,25,23,[[94,420,97,412,105,408,113,410,118,417,119,425,118,429,127,461,108,470,101,434]],locks.profile],
  [435,405,25,23,[[390,417,395,410,400,408,409,409,414,415,413,424,415,432,422,459,405,470,396,432]],locks.profile],
  [737,408,25,23,[[703,418,706,411,713,405,720,405,726,411,727,423,727,432,730,461,710,473,706,428]],locks.profile],
  [1042,414,25,23,[[1046,421,1051,414,1056,412,1062,413,1067,419,1068,423,1065,431,1064,475,1040,475,1050,439,1049,431,1045,426]],locks.profile],
  [160,737,25,23,[],locks.profile],
  [446,736,25,23,[],locks.profile],
  [743,737,25,23,[],locks.profile],
  [1043,736,25,23,[],locks.profile],
  [152,1053,25,23,[],locks.profile],
  [440,1052,25,23,[],locks.profile]
 ]},
 wand2:{enabled:true,files:["wwand2-a"],sizes:[[1173,1341]],cells:[
  [139,77,25,23,[],locks.profile],
  [436,80,25,23,[[457,110,461,103,467,101,474,107,473,120,460,130,452,122]],locks.profile],
  [728,83,25,23,[],locks.profile],
  [1019,85,25,23,[],locks.profile],
  [135,418,25,23,[],locks.profile],
  [433,419,25,23,[[453,446,458,439,465,439,471,444,472,458,457,468,448,462]],locks.profile],
  [732,423,25,23,[[754,453,757,445,766,444,772,452,771,469,750,472]],locks.profile],
  [1033,427,25,23,[[1048,453,1054,449,1059,450,1064,457,1064,472,1046,470]],locks.profile],
  [146,747,25,23,[],locks.profile],
  [438,752,25,23,[],locks.profile],
  [732,755,25,23,[],locks.profile],
  [1040,755,25,23,[],locks.profile],
  [149,1073,25,23,[],locks.profile],
  [441,1074,25,23,[[460,1100,465,1095,472,1095,478,1100,477,1113,465,1123,458,1115]],locks.profile]
 ]},
 book2:{enabled:true,files:["wbook2-a"],sizes:[[1173,1341]],cells:[
  [143,78,25,23,[],locks.profile],
  [433,78,25,23,[],locks.profile],
  [727,79,25,23,[],locks.profile],
  [1023,80,25,23,[],locks.profile],
  [144,404,25,23,[],locks.profile],
  [437,404,25,23,[],locks.profile],
  [729,404,25,23,[],locks.profile],
  [1028,405,25,23,[],locks.profile],
  [143,725,25,23,[],locks.profile],
  [436,724,25,23,[],locks.profile],
  [730,725,25,23,[],locks.profile],
  [1024,726,25,23,[],locks.profile],
  [143,1057,25,23,[],locks.profile],
  [437,1057,25,23,[],locks.profile]
 ]},
 orb2:{enabled:true,files:["worb2-a"],sizes:[[1173,1341]],cells:[
  [137,63,25,23,[],locks.profile],
  [432,63,25,23,[],locks.profile],
  [726,63,25,23,[],locks.profile],
  [1021,64,25,23,[],locks.profile],
  [138,400,25,23,[],locks.profile],
  [435,401,25,23,[],locks.profile],
  [727,400,25,23,[],locks.profile],
  [1022,402,25,23,[],locks.profile],
  [137,729,25,23,[],locks.profile],
  [434,729,25,23,[],locks.profile],
  [726,730,25,23,[],locks.profile],
  [1017,729,25,23,[],locks.profile],
  [138,1051,25,23,[],locks.profile],
  [434,1052,25,23,[],locks.profile]
 ]},
 spell2:{enabled:true,files:["wspell2-a"],sizes:[[1173,1341]],cells:[
  [139,72,25,23,[],locks.profile],
  [436,73,25,23,[],locks.profile],
  [726,73,25,23,[],locks.profile],
  [1023,72,25,23,[],locks.profile],
  [140,413,25,23,[[156,441,157,436,156,428,160,421,163,421,163,428,170,428,179,418,187,415,194,417,192,453,163,477,135,470]],locks.profile],
  [435,414,25,23,[[443,442,449,436,453,433,461,423,467,414,469,387,496,387,500,440,469,463,444,459]],locks.profile],
  [721,416,25,23,[[735,436,740,429,744,427,748,424,754,416,755,401,746,384,785,381,785,442,752,461,733,446]],locks.profile],
  [1028,421,25,23,[],locks.profile],
  [141,745,25,23,[],locks.profile],
  [439,744,25,23,[],locks.profile],
  [727,742,25,23,[],locks.profile],
  [1035,740,25,23,[],locks.profile],
  [149,1061,25,23,[],locks.profile],
  [445,1061,25,23,[],locks.profile]
 ]},
 block2:{enabled:true,files:["wblock2-a"],sizes:[[1173,1341]],cells:[
  [149,82,25,23,[],locks.profile],
  [440,85,25,23,[],locks.profile],
  [731,91,25,23,[],locks.profile],
  [1025,96,25,23,[],locks.profile],
  [148,433,25,23,[],locks.profile],
  [447,435,25,23,[],locks.profile],
  [743,435,25,23,[],locks.profile],
  [1039,436,25,23,[],locks.profile],
  [158,767,25,23,[],locks.profile],
  [449,763,25,23,[],locks.profile],
  [743,764,25,23,[],locks.profile],
  [1040,766,25,23,[],locks.profile],
  [155,1095,25,23,[],locks.profile],
  [446,1090,25,23,[],locks.profile]
 ]},
 cross2:{enabled:true,files:["wcross2-a"],sizes:[[1173,1341]],cells:[
  [142,75,25,23,[],locks.profile],
  [437,74,25,23,[],locks.profile],
  [730,78,25,23,[],locks.profile],
  [1024,76,25,23,[],locks.profile],
  [144,416,25,23,[],locks.profile],
  [437,418,25,23,[],locks.profile],
  [730,420,25,23,[],locks.profile],
  [1025,426,25,23,[[1036,447,1045,446,1047,440,1056,436,1070,436,1062,473,1028,466]],locks.profile],
  [144,758,25,23,[[152,779,160,779,164,776,165,772,171,768,186,767,185,797,148,795]],locks.profile],
  [433,759,25,23,[[442,780,449,779,453,776,454,770,472,767,477,798,435,798]],locks.profile],
  [730,754,25,23,[[744,778,749,772,753,768,768,767,774,793,738,794]],locks.profile],
  [1025,750,25,23,[],locks.profile],
  [142,1077,25,23,[],locks.profile],
  [438,1077,25,23,[],locks.profile]
 ]},
 fish2:{enabled:true,files:["wfish2-a"],sizes:[[1173,1341]],cells:[
  [133,65,25,23,[],locks.profile],
  [435,65,25,23,[],locks.profile],
  [734,65,25,23,[],locks.profile],
  [1040,67,25,23,[],locks.profile],
  [132,402,25,23,[[152,426,155,420,157,418,159,410,161,394,171,393,178,439,159,447,149,437]],locks.profile],
  [428,404,25,23,[[450,383,448,388,448,395,447,401,446,409,445,413,446,416,442,420,441,424,449,437,476,444,477,366,447,366]],locks.profile],
  [731,406,25,23,[[752,385,750,391,749,399,748,406,747,411,746,416,743,421,742,426,753,441,777,445,777,369,745,369]],locks.profile],
  [1041,407,25,23,[[1059,430,1062,425,1062,422,1065,419,1069,415,1078,419,1074,448,1060,438]],locks.profile],
  [143,733,25,23,[],locks.profile],
  [438,732,25,23,[],locks.profile],
  [731,733,25,23,[],locks.profile],
  [1038,732,25,23,[],locks.profile],
  [134,1058,25,23,[],locks.profile],
  [436,1058,25,23,[],locks.profile]
 ]},
 jab2:{enabled:true,files:["wjab2-a"],sizes:[[1173,1341]],cells:[
  [141,78,25,23,[[166,87,164,90,165,93,163,95,163,98,160,101,160,114,193,118,193,66,166,66]],locks.profile],
  [438,80,25,23,[[463,88,462,92,462,95,460,97,460,100,457,102,457,114,490,120,490,68,463,68]],locks.profile],
  [726,82,25,23,[[751,90,749,92,749,97,748,99,748,102,745,104,745,116,778,122,778,70,751,70]],locks.profile],
  [1019,86,25,23,[[1044,94,1042,96,1042,101,1040,103,1040,106,1038,108,1038,120,1071,126,1071,74,1044,74]],locks.profile],
  [136,422,25,23,[[161,430,159,432,159,437,157,439,157,442,155,444,155,456,188,462,188,410,161,410]],locks.profile],
  [434,423,25,23,[[459,430,457,433,457,438,456,440,456,443,453,445,453,459,486,463,486,411,459,411]],locks.profile],
  [729,426,25,23,[[754,433,752,436,752,441,750,443,750,446,746,447,746,460,781,466,781,414,754,414]],locks.profile],
  [1024,427,25,23,[[1048,425,1047,431,1047,435,1046,437,1046,441,1045,443,1045,447,1042,448,1042,464,1076,467,1076,415,1049,415]],locks.profile],
  [143,741,25,23,[[167,739,166,745,167,749,165,751,165,755,164,757,164,761,161,762,161,778,195,781,195,729,168,729]],locks.profile],
  [436,741,25,23,[[460,739,459,745,460,749,458,751,458,755,457,757,457,761,454,762,454,778,488,781,488,729,461,729]],locks.profile],
  [733,740,25,23,[[757,738,756,744,757,748,755,750,755,754,754,756,754,760,751,761,751,777,785,780,785,728,758,728]],locks.profile],
  [1037,739,25,23,[[1061,737,1060,743,1061,747,1059,749,1059,753,1058,755,1058,759,1055,760,1055,776,1089,779,1089,727,1062,727]],locks.profile],
  [150,1064,25,23,[[175,1071,173,1074,173,1079,171,1081,171,1084,169,1086,169,1100,202,1104,202,1052,175,1052]],locks.profile],
  [443,1065,25,23,[[468,1071,466,1075,466,1080,464,1082,464,1085,462,1087,462,1101,495,1105,495,1053,468,1053]],locks.profile]
 ]},
 hoe2:{enabled:true,files:["whoe2-a"],sizes:[[1173,1341]],cells:[
  [139,67,25,23,[],locks.profile],
  [436,69,25,23,[],locks.profile],
  [724,73,25,23,[],locks.profile],
  [1023,76,25,23,[],locks.profile],
  [139,409,25,23,[],locks.profile],
  [434,411,25,23,[],locks.profile],
  [728,413,25,23,[],locks.profile],
  [1029,418,25,23,[],locks.profile],
  [159,739,25,23,[],locks.profile],
  [465,741,25,23,[],locks.profile],
  [756,740,25,23,[],locks.profile],
  [1057,739,25,23,[],locks.profile],
  [156,1060,25,23,[],locks.profile],
  [442,1059,25,23,[],locks.profile]
 ]},
 offer2:{enabled:true,files:["woffer2-a"],sizes:[[1173,1341]],cells:[
  [145,68,25,23,[],locks.profile],
  [440,69,25,23,[],locks.profile],
  [736,72,25,23,[],locks.profile],
  [1033,76,25,23,[],locks.profile],
  [153,419,25,23,[],locks.profile],
  [446,423,25,23,[],locks.profile],
  [742,429,25,23,[],locks.profile],
  [1035,431,25,23,[],locks.profile],
  [144,745,25,23,[],locks.profile],
  [445,744,25,23,[],locks.profile],
  [734,745,25,23,[],locks.profile],
  [1026,744,25,23,[],locks.profile],
  [153,1058,25,23,[],locks.profile],
  [445,1057,25,23,[],locks.profile]
 ]}
};
const clip=x=>x<=0?0:x>=1?1:x;
const finishes=Object.freeze(Object.keys(CutPlate.ramps));
const limit=12*1024*1024;
const cache=new Map(),tables=new Map();
let bytes=0;
function clear(){cache.clear();bytes=0}
function size(){return {bytes,limit,pages:cache.size}}
function spec(info){
 if(!info)return null;
 const entry=info.palette===undefined?
   info.suit==='plate'&&(info.sex==='w'?Number.isInteger(info.d)&&women[info.action+info.d]:
    info.sex==='m'&&(info.action==='descent'?descent[info.d]:info.d===2&&east[info.action])):
   info.palette;
 if(entry?.enabled!==true||!Array.isArray(entry.files)||!Array.isArray(entry.cells)||
   !Array.isArray(entry.sizes)||entry.sizes.length!==entry.files.length||
   entry.files.length!==info.files?.length||entry.cells.length!==info.pins?.length||
   !entry.files.every((name,i)=>name===info.files[i]))return null;
 return entry
}
function supports(info){return !!spec(info)}
function table(name){
 if(tables.has(name))return tables.get(name);
 const ramp=CutPlate.ramps[name].map(row=>row.match(/../g).map(x=>parseInt(x,16)));
 const values=new Float32Array(256*3);
 for(let l=0;l<256;l++){
  // Preserve the dark separation of the engraved plates and the nearly
  // white speculars. The source has warmer midtones than the rig's plate.
  const lit=Math.round(l*(.91+.09*clip((l-100)/112)));
  const t=clip((lit-18)/190)*2,j=t<1?0:1;
  for(let c=0;c<3;c++){
   const a=ramp[j][c],base=a+(ramp[j+1][c]-a)*(t-j);
   values[l*3+c]=base*(.45+.55*clip(lit/27))+(255-base)*clip((lit-210)/46)
  }
 }
 tables.set(name,values);return values
}
function foreground(paths,x,y){
 for(const path of paths){
  let inside=false;
  for(let j=0,k=path.length-2;j<path.length;k=j,j+=2){
   const a=path[j],b=path[j+1],c=path[k],d=path[k+1];
   if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside
  }
  if(inside)return true
 }
 return false
}

function hairMask(path,im,x,y,rect){
 if(!path)return null;
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 for(let i=0;i<path.length;i+=2){
  left=Math.min(left,path[i]);right=Math.max(right,path[i]);
  top=Math.min(top,path[i+1]);bottom=Math.max(bottom,path[i+1]);
 }
 // Within the measured hair region, count warm neighbors around each
 // highlight before recoloring. Shoulder reflections are cooler and broader.
 const [sx,sy,w,h]=rect;
 const stride=right-left+7,rows=bottom-top+7;
 const area=new Uint32Array(stride*rows),p=im.data;
 for(let j=1;j<rows;j++){
  const py=y+top+j-4;
  let count=0;
  for(let i=1;i<stride;i++){
   const px=x+left+i-4,k=4*(py*im.width+px);
   if(px>=sx&&py>=sy&&px<sx+w&&py<sy+h&&p[k+3]>64&&
      p[k]-p[k+1]>=16&&p[k+1]-p[k+2]>=7&&p[k]-p[k+2]>.45*(p[k]+20))count++;
   area[j*stride+i]=area[(j-1)*stride+i]+count
  }
 }
 return {left,right,top,bottom,paths:[path],area,stride}
}
function recolor(im,rect,cell,values){
 const [x0,y0,w,h]=rect,[cx,cy,rx,ry,front]=cell;
 const {data:p,width}=im,mask=hairMask(cell[5],im,cx,cy,rect);
 for(let y=y0;y<y0+h;y++){
  const dy=(y-cy)/ry,yd=dy*dy;
  const row=mask&&y-cy>=mask.top&&y-cy<mask.bottom;
  for(let x=x0,i=4*(y*width+x0);x<x0+w;x++,i+=4){
   if(!p[i+3])continue;
   const r=p[i],g=p[i+1],b=p[i+2],l=Math.round(.27*r+.59*g+.14*b);
   if(l<=23)continue;
   let mix=clip((l-23)/27);
   if(row&&x-cx>=mask.left&&x-cx<mask.right){
    const {stride,area,left,top}=mask;
    const offset=(y-cy-top)*stride+x-cx-left,bottom=offset+7*stride;
    const warm=area[bottom+7]-area[bottom]-area[offset+7]+area[offset];
    const keep=clip((warm-8)/19);
    if(keep&&foreground(mask.paths,x-cx,y-cy)&&!(front&&foreground(front,x,y))){
     mix*=1-keep;
     if(!mix)continue
    }
   }
   if(yd<1.465){
    const dx=(x-cx)/rx,sq=dx*dx+yd;
    if(sq<1.465&&!(front&&foreground(front,x,y))){
     if(sq<=1)continue;
     mix*=clip((Math.sqrt(sq)-1)/.21)
    }
   }
   // The cool plate, warm rivets, ochre trim and red belt share
   // highlights. Use channel spread relative to brightness for the mask.
   const metal=clip((.58-(r-b)/(r+20))/.16);
   const trim=(1-metal)*clip((l-45)/42)*clip((2*g-r-b+18)/32);
   const m=mix*metal*.88,t=mix*trim*.70,j=l*3;
   p[i]=r+(values[j]-r)*m+(1.32*l-r)*t;
   p[i+1]=g+(values[j+1]-g)*m+(1.04*l-g)*t;
   p[i+2]=b+(values[j+2]-b)*m+(.66*l-b)*t
  }
 }
}
// Keep the uncoated baseline on the same canvas sampling path as a finish.
// Chromium uses a different downsampling kernel for Image vs canvas sources.
// The optional argument only applies to reviewed banks.
function image(info,source,finish,matchSampling=false){
 if(!source||!finish||(finish==='Original'&&!matchSampling)||!Object.hasOwn(CutPlate.ramps,finish))return source;
 const data=spec(info);
 if(!data)return source;
 const k=info.pages?.indexOf(source);
 if(!(k>=0))return source;
 const {width:w,height:h}=source;
 const [sw,sh]=data.sizes[k]||[];
 if(w!==sw||h!==sh)return source;
 const key=data.files[k]+'|'+finish;
 const hit=cache.get(key);
 if(hit){
  cache.delete(key);
  if(hit.source===source&&hit.data===data){
   cache.set(key,hit);return hit.sheet
  }
  bytes-=hit.cost
 }
 const cost=w*h*4;
 if(!cost||cost>limit)return source;
 const list=[];
 const cw=w/info.columns,ch=h/info.rows;
 for(let j=0;j<info.pins.length;j++){
  const [page,n]=info.pins[j];
  if(page!==k)continue;
  const rect=info.rects?.[n]||[Math.round(n%info.columns*cw),Math.round(Math.floor(n/info.columns)*ch),Math.floor(cw),Math.floor(ch)];
  const cell=data.cells[j];
  if(!Array.isArray(cell)||!cell.slice(0,4).every(Number.isFinite)||!(cell[2]>0&&cell[3]>0))return source;
  if(cell[4]&&(!Array.isArray(cell[4])||!cell[4].every(poly=>Array.isArray(poly)&&poly.length>=6&&!(poly.length%2)&&poly.every(Number.isFinite))))return source;
  if(cell[5]&&(!Number.isInteger(cell[0])||!Number.isInteger(cell[1])||!Array.isArray(cell[5])||cell[5].length<6||cell[5].length%2||!cell[5].every(n=>Number.isInteger(n)&&Math.abs(n)<=128)))return source;
  if(!Array.isArray(rect)||!rect.every(Number.isInteger)||rect[0]<0||rect[1]<0||rect[0]+rect[2]>w||rect[1]+rect[3]>h)return source;
  if(cell[0]<rect[0]||cell[0]>=rect[0]+rect[2]||cell[1]<rect[1]||cell[1]>=rect[1]+rect[3])return source;
  list.push([rect,cell])
 }
 // Evict the oldest pages before creating another full-size surface.
 while(bytes+cost>limit){
  const oldest=cache.keys().next().value;
  bytes-=cache.get(oldest).cost;cache.delete(oldest)
 }
 const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
 const g=sheet.getContext('2d',{willReadFrequently:true});
 g.drawImage(source,0,0);
 if(finish!=='Original'){
  const frame=g.getImageData(0,0,w,h),values=table(finish);
  for(const [rect,cell] of list)recolor(frame,rect,cell,values);
  g.putImageData(frame,0,0)
 }
 bytes+=cost;
 cache.set(key,{source,data,cost,sheet});return sheet
}
return {supports,finishes,image,clear,size,spec,table}
})();

;
// W26 wardrobe turns and W30 whole-body fitting. Inputs are unscaled native
// sheet pixels and projected cm. Only the reusable body layer is drawn here.
const Tailor=(()=>{
'use strict';
const {abs,cos,sin,sqrt,min,max,hypot,floor,ceil,round}=Math;
const sat=x=>max(0,min(1,x)),limit=(x,a,b)=>max(a,min(b,x));
const original={suit:'plate',finish:'Original',face:'Standard',hair:'Loose',hat:'none',color:'Brown',dye:'Original',gloves:'Outfit'};
const fields=Object.keys(original);
function options(sex){
 const w=Wardrobe.options(sex);
 return {suit:w.suits,finish:Object.keys(CutPlate.ramps),face:['Standard','Light','Dark'],hair:w.hair,hat:w.hats,color:w.colors,dye:w.dyes,gloves:w.gloves}
}
const robes=new Set(['robe','hood','death']);
const key=look=>[look.sex,look.named,look.cloth,...fields.map(k=>look[k]??original[k])].join('|');
const preset=look=>!look.face&&!look.named&&fields.every(k=>(look[k]??original[k])===original[k]);
const point=v=>Array.isArray(v)&&v.length===2&&Number.isFinite(v[0])&&Number.isFinite(v[1]);
function tracks(points){
 if(!Array.isArray(points)||points.length!==14)return false;
 for(const pair of points)if(!point(pair))return false;
 return true
}
function rectangle(r,im){
 if(!Array.isArray(r)||r.length!==4)return false;
 const [x,y,w,h]=r;
 return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(w)&&Number.isInteger(h)&&x>=0&&y>=0&&w>0&&h>0&&
   (!im||x+w<=im.width&&y+h<=im.height)
}
function contains(r,p){
 return p[0]>=r[0]&&p[1]>=r[1]&&p[0]<r[0]+r[2]&&p[1]<r[1]+r[3]
}
function supports(info,look){
 if(!info||!['m','w'].includes(info.sex)||info.suit!=='plate'||!Number.isInteger(info.d)||info.d<0||info.d>7||
   !Number.isInteger(info.rows)||info.rows<1||!Number.isInteger(info.columns)||info.columns<1||
   typeof info.action!=='string'||!info.action||
   !Array.isArray(info.files)||!info.files.length||
   !Array.isArray(info.pins)||info.pins.length!==14||
   !Array.isArray(info.density)||info.density.length!==14)return false;
 for(const file of info.files)if(typeof file!=='string'||!file)return false;
 const meta=PaintPalette.spec(info);
 if(!meta&&(!tracks(info.faces)||!tracks(info.belts)))return false;
 if(info.scalp&&!tracks(info.scalp)||info.origins&&!tracks(info.origins))return false;
 if(info.guideTechnique&&!Accents.skills.has(info.guideTechnique))return false;
 for(let i=0;i<14;i++){
  const pin=info.pins[i],scale=info.density[i];
  if(!Number.isFinite(scale)||scale<.2||scale>=10)return false;
  if(!Array.isArray(pin)||pin.length!==8&&pin.length!==10||
    !Number.isInteger(pin[0])||pin[0]<0||pin[0]>=info.files.length||
    !Number.isInteger(pin[1])||pin[1]<0||pin[1]>=info.columns*info.rows)return false;
  const rect=info.rects?.[pin[1]],im=info.pages?.[pin[0]];
  if(info.pages&&!im)return false;
  if(rect!==undefined&&(!rectangle(rect,im)||!meta&&(!contains(rect,info.faces[i])||!contains(rect,info.belts[i]))))return false;
  for(let k=2;k<pin.length;k+=2){
   if(k>=6&&pin[k]===null&&pin[k+1]===null)continue;
   if(!Number.isFinite(pin[k])||!Number.isFinite(pin[k+1]))return false
  }
 }
 if(!look)return true;
 if(look.sex!==info.sex||look.action!==info.action)return false;
 const choices=options(info.sex);
 return fields.every(k=>choices[k].includes(look[k]??original[k]))
}
const surfaces=new Map(),prepared=new Map(),ids=new WeakMap(),budget=6*1024*1024;
let serial=0,bytes=0;
function code(obj){if(!ids.has(obj))ids.set(obj,++serial);return ids.get(obj)}
function clear(){surfaces.clear();prepared.clear();bytes=0}
function trim(look){
 if(!look)return clear();
 const selected=key(look);
 for(const [id,item] of surfaces)if(item.outfit!==selected){surfaces.delete(id);bytes-=item.cost}
 for(const id of prepared.keys())if(id!==selected)prepared.delete(id)
}
function size(){return {bytes,limit:budget,pages:surfaces.size,outfits:prepared.size}}
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
async function prepare(info,look){
 if(!look||!supports(info,look))return false;
 if(preset(look))return true;
 const id=key(look);
 if(prepared.has(id))return true;
 const chosen={...original,...look};
 const other={...chosen,sex:'m',hair:'Bald',color:'Brown',hat:'none',gloves:'Outfit',face:'Standard'};
 const needsBack=chosen.sex==='w'&&(chosen.suit!=='plate'||portrait(chosen));
 if(needsBack)await Wardrobe.load(other);
 const panel=needsBack?Wardrobe.sheets(other).src:null;
 await Wardrobe.load(chosen);
 const src=Wardrobe.sheets(chosen);
 if(!src)return false;
 if(prepared.size>=2)prepared.delete(prepared.keys().next().value);
 prepared.set(id,{...src,panel,look:chosen});
 return true
}
function inside(paths,x,y){
 for(let n=0;n<paths.length;n++){
  const path=paths[n];let hit=false;
  for(let j=0,k=path.length-2;j<path.length;k=j,j+=2){
   const ay=path[j+1],by=path[k+1];
   if((ay>y)!==(by>y)&&x<path[j]+(y-ay)*(path[k]-path[j])/(by-ay))hit=!hit
  }
  if(hit)return true
 }
 return false
}
// The measured anchor is on the skull. The old arm polygons describe
// the pieces of armor projected over that skull on the source page.
function origin(q,p){
 const i=p.i,info=q.info,sex=info.sex,d=info.d,angle=min(d,8-d),sign=d>4?-1:1;
 const [x,y,w,h]=q.source,u=1/q.s,point=v=>[(v[0]-q.where[0])*u,(v[1]-q.where[1])*u,v[2]];
 const right=q.visibleR?point(q.right):null,left=q.visibleL?point(q.left):null;
// Use the fitted native silhouette before detail is lost in the field WebP.
 const track=q.info.track?.[p.i];
 if(!track)throw Error('Missing wardrobe track');
 const screen=(x,i)=>(x*.1-q.where[i%2])*u;
 const [cx,cy,nx,ny,bx,by]=track.slice(0,6).map(screen);
 const projected=point(p.head);
 const masks=(track[7]||[]).map(path=>path.map((v,i)=>screen(v,i)+q.source[i%2]));
 const locks=track[8]?.map(v=>v*.1*u);
 return {sex,d,p,angle,sign,x,y,w,h,u,point,right,left,bow:info.action==='bow',high:info.guideTechnique==='archery.gale-shot',front:masks,meta:locks?[cx+x,cy+y,0,0,masks,locks]:null,
  dx:(cx-projected[0])/u,dy:(cy-projected[1])/u,female:sex==='w',cx,cy,nx,ny,bx,by,top:cy-(sex==='w'?13.3:14.8)*u,xt:cx,roll:track[6]/1000}
}
function portrait(look){
 return !!look.named||!!look.face||look.hair!=='Loose'||look.hat!=='none'||look.color!=='Brown'||look.suit==='hood'||look.suit==='death'
}
function makeMask(m,p,src,action){
 const {cx,cy,u,angle,sign,w,h,front,female}=m;
 const head=new Uint8Array(w*h),under=new Uint8Array(w*h),metal=new Uint8Array(w*h),warm=new Uint16Array((w+1)*(h+1)),stride=w+1;
 const l=max(0,floor(cx-44*u)),r=min(w,ceil(cx+44*u)),t=max(0,floor(cy-37*u)),b=min(h,ceil(cy+63*u));
 const solid=new Uint16Array(warm.length);const radius=max(1,round(u*2.1));
 for(let y=t;y<b;y++){
  let row=0,opacity=0;
  for(let x=l;x<r;x++){
   const i=(y*w+x)*4,R=src[i],G=src[i+1],B=src[i+2];
   if(src[i+3]>55){opacity++;if(R-G>=13&&G-B>=7&&(R-B)>.43*(R+20)&&R-G<3.15*(G-B))row++}
   const o=(y+1)*stride+x+1;warm[o]=warm[o-stride]+row;solid[o]=solid[o-stride]+opacity
  }
 }
 // At 72 px the far sleeve shares a few pixels with the old haircut on
 // these raised wrists. Use the neighboring steel to carry it under the head.
 const cuff=!m.right&&(female&&m.d===6&&action==='descent'&&p.i===2||
   !female&&m.d===0&&action==='jab'&&(p.i===6||p.i===7));
 const locks=m.meta?.[5]?[m.meta[5]]:null;
 // In the southwest bow draw some far knuckles peek out from
 // behind the jaw, but the hand has no visible grip pin.
 const cheek=m.bow&&m.high&&!female&&!m.right&&m.d===5;
 const arms=[p.right,p.left].map((a,i)=>{
  const palm=i?m.left:m.right;
  const elbow=m.point(a[1]),fist=m.point(a[2]),shoulder=m.point(a[0]);
  if(!palm&&m.bow&&i===0&&m.d===7&&elbow[0]>fist[0]+11*u&&fist[1]<cy+17*u&&hypot(fist[0]-cx,fist[1]-cy)<30*u){
   m.drawHand=fist;
   return [fist[0],fist[1],elbow[0],elbow[1],fist[2]-p.head[2],elbow[2]-p.head[2],shoulder[0],shoulder[1],true]
  }
  return palm&&[palm[0],palm[1],elbow[0]+(palm[0]-fist[0])*.33,elbow[1]+(palm[1]-fist[1])*.33,fist[2]-p.head[2],elbow[2]-p.head[2],shoulder[0],shoulder[1]]
 });
 for(let y=t;y<b;y++)for(let x=l;x<r;x++){
  const n=y*w+x,k=4*n;
  if(src[k+3]<3)continue;
  const a=(x-cx)*sign/u,v=(y-cy)/u,ax=abs(a);
  const L=max(l,x-radius),R=min(r,x+radius+1),T=max(t,y-radius)*stride,B=min(b,y+radius+1)*stride;
  const occupied=solid[B+R]+solid[T+L]-solid[B+L]-solid[T+R];
  const hot=(warm[B+R]+warm[T+L]-warm[B+L]-warm[T+R])/max(1,occupied);
  const stroke=front.length>0&&inside(front,x+m.x,y+m.y);
  let fore=stroke?1:0,arm=0,knuckle=0;
  for(let z=0;z<2;z++){
   const hand=arms[z];if(!hand)continue;
   const px=hand[0],py=hand[1],ex=hand[2],ey=hand[3],z0=hand[4],z1=hand[5];
   const vx=ex-px,vy=ey-py,dx=x-px,dy=y-py,j=sat((vx*dx+vy*dy)/max(1,vx*vx+vy*vy));
   const mx=dx-j*vx,my=dy-j*vy,rr=sqrt(mx*mx+my*my)/u,depth=z0+j*(z1-z0);
   if(hand[8]){
    const wrist=sat((9.4-rr)/2.8)*sat((-a-11)/4);
    arm=max(arm,wrist);
    under[n]=max(under[n],round(255*wrist));
    knuckle=max(knuckle,wrist*sat((.76-hot)/.27));
    continue
   }
   const sleeve=10.6+1.8*j;
   const hit=sat((sleeve-rr)/3.2);
   arm=max(arm,hit);
   // Replacing long hair uncovers the far wrist and sleeve. The rear
   // sleeve may only fill pixels formerly occupied by the old haircut.
   if(py<cy+u*7&&depth< -3&&v<16)under[n]=max(under[n],round(255*sat((sleeve-1.7-rr)/2.7)));
   if(py<cy-u*5&&z0<0&&z1<1&&v<18&&v> -13){
    const wx=hand[6]-ex,wy=hand[7]-ey,dx=x-ex,dy=y-ey;
    const q=sat((wx*dx+wy*dy)/max(1,wx*wx+wy*wy));
    const r=sqrt((dx-wx*q)**2+(dy-wy*q)**2)/u;
    under[n]=max(under[n],round(255*sat((9.4+3.7*q-r)/2.5)))
   }
   if(z0>0||v< -9||ax>16)knuckle=max(knuckle,sat((8.6-sqrt(dx*dx+dy*dy)/u)/2.5));
   if(!stroke&&depth> -3)fore=max(fore,hit*sat((.55-hot)/.28))
  }
  if(cheek&&a>10&&a<23&&v> -.75&&v<14){
   const patch=sat((a-10)/3)*sat((.78-hot)/.21);
   arm=max(arm,patch);
   knuckle=max(knuckle,patch)
  }
  const wide=(v<10?23:21),side=angle>0&&angle<4;
  const ext=side?a<(v>10?15:wide)&&a>-(female?39:31):ax<(female?29:25);
  const ends=female?(angle===4?36:54):22;
  const lower=v>15;
  const margin=src[k+3]<150;
  const threshold=lower? .41:.23;
  const clump=!locks||inside(locks,x+m.x-m.meta[0],y+m.y-m.meta[1]);
  const isHair=ext&&v>-25&&v<ends&&(clump||!lower||hot>.7||margin);
  const skin=src[k]-src[k+1]>10&&src[k+1]-src[k+2]>7&&src[k]-src[k+2]>.42*(src[k]+20);
  const color=isHair?sat((hot-threshold+(margin? .19:0))/.2):0;
  const jaw=side&&a>6&&a<20&&v>-6&&v<16&&skin;
  const shape=v<15&&v>-24&&ax<19.5?1:0;
  const noMetal=sat((hot-.12)/.15);
  const inSkull=(a/13.5)**2+(v/16)**2<1.05;
  const erase=max(jaw&&hot>.19?1:0,color,shape*noMetal,inSkull&&v<7?1:0,skin&&ax<19&&v<15&&v>-20&&hot>.23?1:0);
  const hard=jaw&&hot>.18&&arm<.75&&!stroke?0:max(stroke?1:0,arm*sat((.66-hot)/.33),!skin&&ax>13&&v> -5&&!margin?sat((.43-hot)/.14):0);
  if(!stroke&&v>14&&v<39&&angle>0&&angle<4&&a>-16&&a<17&&src[k+3]>100){
   fore=max(fore,sat((.32-hot)/.22)*sat((v-14)/7))
  }
  head[n]=round(erase*255*(1-max(hard,knuckle)));metal[n]=round(fore*255);
  if(cuff&&x>cx+2&&x<cx+10&&v>-.5&&v<16&&src[k+3]>72){
   for(let i=0;i<=3&&x+i<r;i++){
    const j=k+i*4;
    if(src[j+3]>80&&src[j]-src[j+2]<.41*(src[j]+20)){
     under[n]=max(under[n],i<2?255:i===2?212:137);
     break
    }
   }
  }
  if(arm===0&&!stroke){
   const crown=v< -3&&v> -23&&ax<18;
   const fringe=side&&a< -9&&a> -24&&v> -4&&v<11.8&&hot>.12;
   if(crown||fringe)head[n]=255
  }
 }

 connected(m,head,l,r,t,b);
 m.head=head;m.metal=metal;m.under=under;
 return m
}
// Select only warm paint connected to the head. Trim and rivets can
// otherwise masquerade as the end of a long hair lock.
function connected(m,head,l,r,t,b){
 const {cx,cy,u,w}=m,queue=new Int32Array((b-t)*(r-l)),seen=new Uint8Array(head.length);
 let tail=0;
 for(let y=max(t,floor(cy-15*u));y<min(b,ceil(cy+9*u));y++)
 for(let x=max(l,floor(cx-13*u));x<min(r,ceil(cx+13*u));x++){
  const n=y*w+x;if(head[n]>115){queue[tail++]=n;seen[n]=1}
 }
 for(let j=0;j<tail;j++){
  const n=queue[j];
  for(let a=-w;a<=w;a+=w)for(let d=-1;d<=1;d++){
   const k=n+a+d;
   if(head[k]>=30&&!seen[k]){queue[tail++]=k;seen[k]=1}
  }
 }
 for(let y=t;y<b;y++)for(let x=l;x<r;x++){
  const n=y*w+x;
  if(!seen[n])head[n]=0
 }
}
function infill(m,asset){
 const {angle}=m;
 const rear=angle<3,delta=rear?264:0;
 const book=asset.panel||asset.src;
 const patch=book.getContext('2d',{willReadFrequently:true}).getImageData(delta+75,640+96,115,88);
 return patch.data
}
// A shorter cut uncovers part of the far sleeve. Find its nearest
// visible steel and fold the painted edge inward under the new cut.
function nearEdge(m,src,l,r,t,b){
 const {w,h,head,u,cx,cy}=m,d=new Uint16Array(w*h),refs=new Int32Array(w*h);
 d.fill(4000);
 b=min(b,ceil(cy+29*u));
 function step(n,v,cost){
  const f=d[v]+cost;
  if(f<d[n]){d[n]=f;refs[n]=refs[v]}
 }
 for(let y=t;y<b;y++)for(let x=l;x<r;x++){
  const n=y*w+x,k=n*4;
  if(head[n]<72&&src[k+3]>202&&src[k]>62&&src[k]-src[k+2]<.35*(src[k]+20)&&
     (m.metal[n]>145||head[n+w]<95&&src[k+w*4+3]>190&&src[k+w*4]-src[k+w*4+2]<.38*(src[k+w*4]+20))){d[n]=0;refs[n]=n;continue}
  if(x>l)step(n,n-1,3);
  if(y>t){step(n,n-w,3);if(x>l)step(n,n-w-1,4);if(x+1<r)step(n,n-w+1,4)}
 }
 for(let y=b-1;y>=t;y--)for(let x=r-1;x>=l;x--){
  const n=y*w+x;if(!d[n])continue;
  if(x+1<r)step(n,n+1,3);
  if(y+1<b){step(n,n+w,3);if(x+1<r)step(n,n+w+1,4);if(x>l)step(n,n+w-1,4)}
 }
 return {d,refs}
}
function removeHead(m,rgba,src,asset){
 const {cx,cy,u,w,h,angle,sign,nx,ny,bx,by,head,female}=m;
 const l=max(0,floor(cx-44*u)),r=min(w,ceil(cx+44*u)),t=max(0,floor(cy-26*u)),b=min(h,ceil(cy+58*u));
 const donor=asset.look.suit==='plate'?infill(m,asset):null,{d,refs}=nearEdge(m,src,l,r,t,b);
 const side=angle>0&&angle<4;
 const custom=asset.look.suit!=='plate';
 const upper=angle===0?10:angle===4?11.5:11;
 const seam=cy+upper*u;
 const cold=(x,y)=>head[y*w+x]<70&&src[(y*w+x)*4+3]>152;
 for(let y=t;y<b;y++){
  const spine=nx+(bx-nx)*sat((y-ny)/max(1,by-ny));
  const v=(y-cy)/u;
  let left=Infinity,right=-Infinity;
  for(let x=l,run=0;x<r;x++){
   if(cold(x,y)){
    run++;
    if(run>=2.7*u){left=min(left,x-run+1);right=x}
   }else run=0
  }
  const sideWidth=side?21:24;
  for(let x=l;x<r;x++){
   const n=y*w+x,k=n*4;
   if(!head[n])continue;
   const a=(x-cx)*sign/u,ax=abs(a),du=(x-spine)/u;
   const inside=x>left&&x<right;
   const inset=sat(min(x-left,right-x)/(5*u));
   const nape=angle===1&&a<0,drop=nape? .085:.36;
   const row=upper+max(0,ax-5)*drop-inset*(nape?1:2);
   const sw=inside?46:sideWidth-3+max(0,1-abs(v-24)/16)*(female?8:6);
   let bridge=sat((v-row+(nape?1.85:1.3))/1.9)*sat((sw-abs(du))/2);
   if(v<16&&side&&a>6)bridge*=sat((13-a)/5);
   if(v<16&&ax>12&&a>0&&side&&!inside)bridge=0;
   if(angle===2&&a< -3){
    const lip=10.95+.022*(ax-20)**2;
    const rim=sat((v-lip+1.1)/1.85);
    const art=sat((31-ax)/6)*sat((30-abs(du))/4)*sat((11-d[n]/(3*u))/5);
    bridge=max(bridge,rim*art)
   }
   const sleeve=m.under[n]/255;
   bridge=max(bridge,sleeve);
   const change=head[n]/255;
   if(bridge>0&&custom){
    const shadow=1-change*(1-sat((v-7)/17))*(.4-.25*sleeve);
    for(let c=0;c<3;c++)rgba[k+c]*=shadow
   }else if(bridge>0){
    const S=du+sign*(side?1:0);
    const span=abs(S),limb=sat((span-15)/6);
    const sx=limit(57+S*(1.13+.11*limb),4,110);
    const sy=limit(12+(y-seam)*57/max(1,by-seam)-max(0,span-15)*.36,9,86);
    const xx=floor(sx),yy=floor(sy),a=sx-xx,b=sy-yy,offset=(yy*115+xx)*4;
    const rim=sat(1-abs(v-13.4+.006*du*du)/1.15)*sat((20-span)/6);
    const shade=(.51+.44*sat((v-8)/12))*(1-.4*rim)*(.87+.13*sat((v-10)/11));
    // Keep the uncovered plate behind shorter hair in the field steel palette.
    const neutral=asset.look.finish==='Original';
    for(let i=0;i<3;i++){
     const j=offset+i;
     const c=((1-b)*(donor[j]+a*(donor[j+4]-donor[j]))+b*(donor[j+460]+a*(donor[j+464]-donor[j])))*shade*(neutral?(i===0?1:i===1?1.025:1.085):1);
     rgba[k+i]+=((donor[offset+3]>112?c:i===0?75:i===1?61:48)-rgba[k+i])*change
    }
   }
   rgba[k+3]*=1-change*(1-bridge);
   const dist=d[n]/(3*u);
   if(v<26&&dist<14){
    const edge=refs[n],a0=edge%w,b0=floor(edge/w);
    const high=(b0-cy)/u;
    const inboard=abs(a0-cx)>u*8&&ax>4&&abs(a0-cx)<u*34&&abs(du)<30;
    const highRim=sat((v-high+(inboard?3.8:1.1))/3);
    const depth=sat((v+11)/14);
    const grow=inboard?9.5+3*depth:3.1;
    const cover=max(highRim,sat((v-2)/7)*sat((13-high)/4))*sat((grow-dist)/3.5)*sat((27-v)/9)*sat((v+12)/7)*(inboard&&high>5?sat((v-high+1.2-.23*dist)/2.4):1);
    if(cover>0){
     const ref=edge*4,z=max(0,min(1,5*u/max(1,dist*u)));
     const au=round(a0+(a0-x)*z*.82),bv=round(b0+(b0-y)*z*.74);
     const j=bv*w+au,f=au>=l&&au<r&&bv>=t&&bv<b&&d[j]===0?j*4:ref;
     const shade=(.65+.18*sat(dist/3)-.41*sat((dist-2)/7))*(.73+.27*depth);
     const tex=sat(1.25-dist/5),coverMix=cover*change*(1-.92*bridge);
     for(let i=0;i<3;i++)rgba[k+i]+=(((rgba[f+i]*tex+(custom?rgba[k+i]:i===0?119:i===1?96:76)*(1-tex))*shade)-rgba[k+i])*coverMix;
     rgba[k+3]=max(rgba[k+3],src[k+3]*cover)
    }
   }
  }
 }
}
// Remove a thin edge of the old haircut that can stay attached to
// the shoulder. Do this before painting the replacement hair and hat.
function ridges(m,rgba){
 const {w,h,cx,cy,u,head,metal}=m;
 const limit=ceil(2.9*u),l=max(0,floor(cx-33*u)),r=min(w,ceil(cx+33*u));
 for(let y=max(0,floor(cy-9*u));y<min(h,ceil(cy+26*u));y++){
  const row=y*w;
  for(let x=l;x<r;){
   if(rgba[4*(row+x)+3]<84){x++;continue}
   const from=x;
   let cut=false,arm=false;
   for(;x<r&&rgba[4*(row+x)+3]>=84;x++){
    const n=row+x;
    if(metal[n]>95)arm=true;
    if(head[n+1]>60||head[n-1]>60||head[n]>60)cut=true
   }
   if(x-from>limit||!cut||arm||from===l||x===r)continue;
   const X=.5*(from+x-1),clear=8*u;
   if(m.right&&hypot(m.right[0]-X,m.right[1]-y)<clear||
      m.left&&hypot(m.left[0]-X,m.left[1]-y)<clear||
      m.bow&&m.high&&!m.female&&m.d===5&&X<cx&&y<cy+13*u&&y>cy-u)continue;
   for(let i=from;i<x;i++)rgba[4*(row+i)+3]=0
  }
 }
}
function scraps(m,pixels,pad){
 const {cx,cy,u,w,h}=m;
 const stride=w+pad*2;
 const x0=max(0,floor(cx-46*u)),x1=min(w,ceil(cx+46*u)),y0=max(0,floor(cy-35*u)),y1=min(h,ceil(cy+50*u));
 const dz=x1-x0,tall=y1-y0,q=new Int32Array(dz*tall),seen=new Uint8Array(dz*tall);
 const count=q.length;
 const start=((y0+pad)*stride+x0+pad)*4+3;
 const small=ceil(u*u*42),gap=ceil(u*.7);
 const alpha=i=>pixels[start+(floor(i/dz)*stride+i%dz)*4];
 for(let i=0;i<count;i++){
  if(seen[i]||alpha(i)<72)continue;
  let tail=1,outer=false;
  seen[i]=1;q[0]=i;
  for(let j=0;j<tail;j++){
   const k=q[j],x=k%dz,y=floor(k/dz);
   if(x===0||x===dz-1||y===0||y===tall-1){outer=true;continue}
   for(let d=-dz;d<=dz;d+=dz)for(let a=-1;a<=1;a++){
    const b=k+d+a;
    if(!seen[b]&&alpha(b)>=72){seen[b]=1;q[tail++]=b}
   }
  }
  if(outer||tail>small)continue;
  for(let j=0;j<tail;j++){
   const k=q[j],y=floor(k/dz),x=k%dz;
   for(let v=max(0,y-gap);v<=min(tall-1,y+gap);v++)for(let a=max(0,x-gap);a<=min(dz-1,x+gap);a++){
    const offset=start+(v*stride+a)*4;
    if(pixels[offset]<72||x===a&&v===y)pixels[offset]=0
   }
  }
 }
 // Drop faint strands detached from the new silhouette. Keep the
 // sampling fringe of each real opaque edge at its native resolution.
 const reach=max(1,round(1.1*u));
 for(let i=0;i<count;i++){
  const a=alpha(i);
  if(!a||a>=72)continue;
  const x=i%dz,y=floor(i/dz);
  if(x<reach||x+reach>=dz||y<reach||y+reach>=tall)continue;
  let attached=false;
  for(let j=-reach;j<=reach&&!attached;j++)for(let k=-reach;k<=reach;k++){
   if(alpha(i+j*dz+k)>=72){attached=true;break}
  }
  if(!attached)pixels[start+(y*stride+x)*4]=0
 }
}
function stamp(ctx,m,base,asset,pad){
 const {cx,cy,u,sign,angle,metal,w,h,female}=m;
 const n=5-angle,scale=(female? .232:.23)*u;
 const dx=(female?[0,1.5,.6,.2,0]:[0,1.5,.4,0,0])[angle];
 const dy=(female?[1.7,1.8,1.25,.5,.6]:[1.7,1.5,.9,0,-.9])[angle];
 const [hx,hy]=female?[[128,145],[128,147],[131,144],[132,150],[128,158]][angle]:[[128,149],[129,148],[136,151],[133,155],[128,163]][angle];
 ctx.save();ctx.translate(pad+cx+dx*sign*u,pad+cy+dy*u);ctx.scale(scale*sign,scale);
 ctx.drawImage(asset.img,n%3*256,floor(n/3)*320,256,320,-hx,-hy,256,320);ctx.restore();
 const x0=max(0,floor(cx-34*u)),x1=min(w,ceil(cx+34*u)),y0=max(0,floor(cy-37*u)),y1=min(h,ceil(cy+46*u));
 if(x1<=x0||y1<=y0)return ctx.getImageData(0,0,w+pad*2,h+pad*2);
 const stride=w+pad*2;
 const image=ctx.getImageData(0,0,stride,h+pad*2),res=image.data;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const n=y*w+x,weight=metal[n]*base[n*4+3]/65025;
  if(!weight)continue;
  const i=n*4,j=((y+pad)*stride+x+pad)*4;
  for(let k=0;k<4;k++)res[j+k]+=(base[i+k]-res[j+k])*weight
 }
 return image
}
const plateSuits=new Set(['plate','knight','sunburst','gothic','milanese']);
const leatherSuits=new Set(['studded','leather']);
const plainSuits=new Set(['tunic','work']);
const skinSuits=new Set(['tunic','work','courier','embroidered',...robes]);
function swatches(asset){
 const {src,look,mitt,handId}=asset,female=look.sex==='w';
 const w=512,h=294,g=swatchBrush(w,h);
 // W26 front and back breast, east arm, boot and glove. Isolate the
 // standing figure from each tile's neighbouring figure and hair.
 g.drawImage(src,60,720,144,280,0,0,144,280);
 const rear=asset.panel||src;
 g.drawImage(rear,324,720,144,280,144,0,144,280);
 g.drawImage(src,264+80,80,104,280,288,0,104,280);
 g.drawImage(asset.pants,72,828,120,176,392,108,120,176);
 const hand=handId==='dojo-5';
 if(hand)g.drawImage(mitt,...(female?[116,511,60,60]:[103,495,60,60]),404,12,60,60);
 else g.drawImage(mitt,534,646,60,60,404,12,60,60);
 // The gauntlet and cuff belong to the same item. The fist material
 // comes from the larger doll and the cuff from the turn or item art.
 if(hand){
  const x=female?144:132,y=female?541:526;
  g.save();g.translate(486,88);g.rotate(female?-.281:.112);
  g.drawImage(mitt,x-26,y-95,52,78,-17,-75,34,63);
  g.restore()
 }else g.drawImage(mitt,264+(female?116:117),174,22,42,469,13,34,63);
 const data=g.getImageData(0,0,w,h).data;
 // Mixing local metal detail with the warm source reduces chroma. Restore
 // the W26 tint in the armor sampler, leaving the glove area untouched.
 if(plateSuits.has(look.suit)&&look.suit!=='plate'&&look.finish!=='Original'){
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
   if(i>=392&&j<108||!data[k+3])continue;
   const gray=.27*data[k]+.59*data[k+1]+.14*data[k+2];
   for(let c=0;c<3;c++)data[k+c]+=(data[k+c]-gray)*.24
  }
 }
 const glove=look.gloves,skin=glove==='Bare'||glove==='Outfit'&&skinSuits.has(look.suit);
 const sample=(x,y,r)=>{
  const c=[0,0,0];let count=0;
  for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++){
   const a=4*(w*j+i);if(data[a+3]<190)continue;
   count++;for(let n=0;n<3;n++)c[n]+=data[a+n]
  }
  return count?c.map(a=>a/count):[111,82,62]
 };
 const handColor=sample(434,42,13);
 return {data,w,handColor,skin}
}
function anatomy(m,p,q){
 const {u,nx,ny,bx,by,point}=m;
 const [a,b]=point(p.belt),[c,d]=point(p.neck);
 const vx=(bx-a)/u,vy=(by-b)/u;
 const hx=(nx-c)/u,hy=(ny-d)/u;
 const local=a=>{const [x,y,z]=point(a);return [(x-bx)/u,(y-by)/u,z]};
 const arms=[p.right,p.left].map((arm,j)=>{
  const [A,B,D]=arm.map(local),measured=j?m.left:m.right||m.drawHand;
  const dx=measured?limit((measured[0]-bx)/u-D[0],-19,19):0;
  const dy=measured?limit((measured[1]-by)/u-D[1],-19,19):0;
  A[0]+=.76*hx+.24*vx;A[1]+=.76*hy+.24*vy;
  B[0]+=.55*dx+.25*hx+.2*vx;
  B[1]+=.55*dy+.25*hy+.2*vy;
  if(measured){D[0]=(measured[0]-bx)/u;D[1]=(measured[1]-by)/u}
  // Every projected capsule, including extended fingers, is contained
  // inside this box. Skip both segment solves outside the whole arm.
  return {a:A,b:B,d:D,visible:!!measured,
    minX:min(A[0]-16,B[0]-16,D[0]-18),maxX:max(A[0]+16,B[0]+16,D[0]+18),
    minY:min(A[1]-16,B[1]-16,D[1]-18),maxY:max(A[1]+16,B[1]+16,D[1]+18),
    length:hypot(D[0]-B[0],D[1]-B[1]),upper:segment(A,B),lower:segment(B,D)}
 });
 const feet=[local(q.rear),local(q.lead)],legs=p.legs.map(leg=>{
  const [A,B,D,F]=[leg.hip,leg.knee,leg.ankle,leg.foot].map(local);
  const raw=feet[leg.back?0:1];
  const raw2=feet[leg.back?1:0];
  const len=q=>hypot(q[0]-F[0],q[1]-F[1]);
  const t=len(raw)<len(raw2)?raw:raw2;
  const tx=limit(t[0]-F[0],-16,16),ty=limit(t[1]-F[1],-16,16);
  A[0]+=vx;A[1]+=vy;
  B[0]+=.5*(tx+vx);B[1]+=.5*(ty+vy);
  D[0]+=tx;D[1]+=ty;F[0]+=tx;F[1]+=ty;
  return {a:A,b:B,d:D,f:F,upper:segment(A,B),lower:segment(B,D)}
 });
 return {arms,legs,neck:[(nx-bx)/u,(ny-by)/u,p.neck[2]],belt:[0,0,p.belt[2]]}
}
// Find the projected position along a segment and the cross-section
// using the same guide coordinates as the measured grips and soles.
function segment(A,B){
 const dx=B[0]-A[0],dy=B[1]-A[1],ss=max(1,dx*dx+dy*dy);
 return {x:A[0],y:A[1],z:A[2],dx,dy,dz:B[2]-A[2],ss,len:sqrt(ss)}
}
function section(x,y,S,out){
 const rx=x-S.x,ry=y-S.y,{dx,dy}=S;
 const k=(rx*dx+ry*dy)/S.ss,t=sat(k);
 out.u=k;out.t=t;out.z=S.z+t*S.dz;
 out.side=(rx*dy-ry*dx)/S.len;
 const sx=rx-t*dx,sy=ry-t*dy;
 out.r=sqrt(sx*sx+sy*sy)
}
function fabric(dst,k,data,a,lum,weight,kind,shade=1){
 if(weight<=0||data[a+3]<76)return;
 const plate=kind===1;
 const light=plate? .51+lum/239:kind===2? .64+lum/336:.51+lum/260;
 const alpha=weight*sat((data[a+3]-70)/135);
 for(let c=0;c<3;c++){
  const source=data[a+c];
  const match=source*light*shade;
  const next=plate?match*.8+(lum*.92+(source-111)*.14)*.2:match;
  dst[k+c]+=(next-dst[k+c])*alpha
 }
}
// A continuous W26 hem measured over each pair of bent legs. Find the
// fitted outer bearing from the profile and the target knee, then filter
// the edge over a short vertical distance. Never attach one robe per leg.
function skirts(m,asset,legs,src,data,turn,arms){
 const {u,w,h,bx,by,female}=m,{suit}=asset.look;
 const low=suit==='death',hood=suit==='hood',rear=sin(turn)<-.12;
 const mid=(f,i)=>(legs[0][f][i]+legs[1][f][i])*.5;
 const knee=mid('b',1),ankle=mid('d',1),hem=max(38,ankle-(low?3:12));
 const start=rear?(hood?168:low?171:174):(female?(hood?171:low?177:176):(hood?168:low?171:174));
 const bottom=low?(female?(rear?336:333):rear?333:330):female?(hood?(rear?329:322):(rear?326:319)):(hood?(rear?323:318):(rear?318:315));
 const span=hood?(female?42:51):(female?46:56);
 const row0=max(0,floor(by-u)),row1=min(h,ceil(by+hem*u+1));
 const edges=[],skirt=new Uint8ClampedArray(src.length);
 for(const s of [-1,1]){
  const waist=female?15.8:17.8;
  const K=max(...legs.map(leg=>leg.b[0]*s)),A=max(...legs.map(leg=>leg.d[0]*s));
  const peak=limit(max(waist+9,K+15),23,59);
  const end=limit(max(waist+10,peak,A+4),24,58);
  const bend=limit(knee/hem,.43,.77);
  edges.push(t=>{
   // Quadratic drape, flatter at the crease than the thigh underneath.
   const ease=t<=bend?t/bend:1;
   const grow=ease*(1.29-ease*.29);
   return t<=bend?waist+(peak-waist)*grow:
    peak+(end-peak)*((t-bend)/(1-bend))**1.17
  })
 }
 const count=ceil(hem)+1,overlap={};
 for(let side=0;side<2;side++){
  const sign=side?1:-1,edge=edges[side],hull=new Float32Array(count);
  for(let z=0;z<count;z++)hull[z]=edge(sat(z/hem));
  for(let j=row0;j<row1;j++){
   const dy=(j-by)/u,t=sat(dy/hem),z=round(dy);
   if(z<1||z>hem-10)continue;
   const y=j*w,guess=edge(t);
   const cap=guess+min(13,dy*.6+3);
   for(let x=round(bx+sign*cap*u);sign*(x-bx)>u*(guess-1);x-=sign){
    if(x<0||x>=w||src[(y+x)*4+3]<153)continue;
    const px=sign*(x-bx)/u;
    let raised=false;
    for(const arm of arms){
     if(!arm.visible||max(arm.b[1],arm.d[1])+13<dy)continue;
     section(px*sign,dy,arm.lower,overlap);
     if(overlap.r<12.5){raised=true;break}
    }
    if(raised)continue;
    hull[z]=max(hull[z],px+1.35);break
   }
  }
  const smooth=new Float32Array(count);
  for(let z=0;z<count;z++){
   let width=hull[z];
   for(let v=1;v<count;v++){
    const gap=v-z;
    const loss=gap>0?gap*gap*.039:gap*gap*.004;
    width=max(width,hull[v]-loss)
   }
   smooth[z]=width
  }
  const waist=edge(0);
  edges[side]=t=>{
   const z=sat(t)*(count-1),i=min(count-2,floor(z)),y=z-i;
   const local=smooth[i]+y*(smooth[i+1]-smooth[i]);
   return local+(waist-local)*sat(1-z/10)
  }
 }
 const sx=rear?216:72,spin=cos(turn)*.58;
 for(let j=row0;j<row1;j++){
  const y=(j-by)/u,t=sat(y/hem);
  const L=-edges[0](t),R=edges[1](t);
  const centre=(L+R)*.5,radius=(R-L)*.5;
  for(let i=max(0,floor(bx+L*u-1));i<min(w,bx+R*u+1);i++){
   const x=(i-bx)/u,v=(x-centre)/radius,edge=abs(v);
   const end=hem-7.2*edge**2.2;
   let alpha=sat((1-edge)*radius*u+.3)*sat((end-y)*u+.3)*sat((y+1)/3);
   if(!alpha)continue;
   const phase=sat(y/end),cut=phase<.26?(female?18:22)+13*phase/.26:phase<.43?(female?31:35):(female?31:35)+(span-(female?31:35))*(phase-.43)/.57;
   const r=limit(v-spin*.79*(1-v*v),-.986,.986),sample=round(sx+cut*r);
   const hemLine=bottom-(low?6:hood?16:18)*r**2;
   const row=round(start+(hemLine-start)*phase),pos=((row-80)*512+sample)*4;
   if(!data[pos+3])continue;
   const k=(j*w+i)*4,lum=src[k]*.27+src[k+1]*.59+src[k+2]*.14;
   const fold=.22*sat((lum-76)/117)*sat((src[k+3]-30)/217);
   const light=(.92+fold-.21*edge**3)*(1-.19*sat((4-y)/4));
   for(let c=0;c<3;c++)skirt[k+c]=data[pos+c]*light;
   skirt[k+3]=alpha*data[pos+3]
  }
 }
 return skirt
}
// Plate seams and engraved edges should not print through a shirt. Keep
// the painting's broader volume and use the weave's own small highlights.
function clothLight(src,w,h,u){
 const stride=w+1,rad=max(1,round(u*2.65)),size=stride*(h+1);
 const light=new Uint32Array(size),alpha=new Uint32Array(size);
 for(let y=0;y<h;y++){
  let acc=0,solid=0;
  for(let x=0,k=y*w*4,o=(y+1)*stride+1;x<w;x++,k+=4,o++){
   if(src[k+3]>112){
    acc+=(src[k]*7+src[k+1]*15+src[k+2]*4)>>5;solid++
   }
   light[o]=acc+light[o-stride];alpha[o]=solid+alpha[o-stride]
  }
 }
 const result=new Uint8Array(w*h);
 for(let y=0;y<h;y++){
  const a=max(0,y-rad)*stride,b=min(h,y+rad+1)*stride;
  for(let x=0,n=y*w;x<w;x++,n++){
   if(!src[n*4+3])continue;
   const i=max(0,x-rad),j=min(w,x+rad+1);
   result[n]=1.23*(light[b+j]-light[b+i]-light[a+j]+light[a+i])/
     max(1,alpha[b+j]-alpha[b+i]-alpha[a+j]+alpha[a+i])
  }
 }
 return result
}
function dress(m,p,q,asset,src,rgba,swap){
 const {w,h,u,bx,by,head,female,sign}=m;
 const {suit,gloves}=asset.look,plate=plateSuits.has(suit),plain=plainSuits.has(suit);
 const chain=suit==='chain',leather=leatherSuits.has(suit),long=robes.has(suit);
 const cover=suit!=='plate',mitten=gloves!=='Outfit'||cover;
 if(!cover&&!mitten)return;
 const {data,handColor,skin}=asset.swatches||(asset.swatches=swatches(asset));
 const {arms,legs,neck,belt}=anatomy(m,p,q);
 // The native palm already has outstretched fingers. Borrow the glove's
 // material, and leave the finger contour to the registered painting.
 const gestured=arms.map((_,j)=>{
  const hand=Compass.gesture(q.info,p,j?'l':'r');
  return q.info.action==='spell'||q.info.action==='orb'||hand.pose==='offer'||hand.pose==='receive'||hand.pose==='release'&&q.info.action==='throw'
 });
 const chest=(p.a+p.f.chest)*Math.PI/180,hips=(p.a+p.f.hips)*Math.PI/180;
 const scale=female? .93:1;
 const top=female?113:101;
 const offset=(x,y)=>4*(round(x)+(round(y)-80)*512),sleeve=plate?1:0;
 const robe=long?skirts(m,asset,legs,src,data,hips,arms):null;
 const smooth=plate?null:clothLight(src,w,h,u);
 const hit={},low={},seam={},ank={};
 for(let j=0;j<h;j++){
  const y=(j-by)/u,over=sat(y/neck[1]),axis=neck[0]*over;
  const z=belt[2]+(neck[2]-belt[2])*over;
  const ly=limit(y/24,0,1);
  const radius=scale*(15.4+5.2*sin(Math.PI*over)+7*ly+2*abs(sin(chest)));
  const side=cos(hips)+(cos(chest)-cos(hips))*over;
  const front=sin(hips)+(sin(chest)-sin(hips))*over;
  // Turn the front panel out of sight gradually. The shoulders often
  // turn through profile a few frames earlier than the hips.
  const wrap=sat(.56+front*.96);
  const spin=side*4*wrap*(1-wrap);
  const anchor=female?178:170;
  const oy=y<0?anchor+over*(top-anchor):anchor+y*(female?1.97:1.93);
  const rearY=y<0?170-67*over:170+y*1.93;
  const edge=scale*(plate?23:25);
  for(let i=0;i<w;i++){
   const n=j*w+i,k=n*4;
   if(src[k+3]<4){
    if(robe&&robe[k+3])for(let c=0;c<4;c++)rgba[k+c]=robe[k+c];
    continue
   }
   const skinMask=swap&&cover?1:sat(1-head[n]/240);
   if(!skinMask&&!swap)continue;
   const x=(i-bx)/u,dx=x-axis,ax=abs(dx);
   const r=src[k],g=src[k+1],b=src[k+2],raw=.27*r+.59*g+.14*b;
   const lit=smooth?min(181,116+.74*(smooth[n]-116)+.14*(raw-smooth[n])):raw;
   const lum=swap?lit+(112-lit)*head[n]/255:lit;
   const weight=skinMask;
   let handX=0,handY=0,armLight=lum,cuff=0,cuffPos=0,shadow=0,palm=false;
   let armAlpha=0,armCoord,armKind=plate?1:0,armDim=1,hand=0;
   if(y<37){
    for(let j=0;j<2;j++){
     const arm=arms[j];
     if(x<arm.minX||x>arm.maxX||y<arm.minY||y>arm.maxY)continue;
     const {a,b,d,visible}=arm;
     section(x,y,arm.upper,hit);
     const upper=sat((scale*(16-5*hit.t)-hit.r)/4.2);
     if(visible){
      const mx=x-d[0],my=y-d[1],rad=sqrt(mx*mx+my*my);
      const shoulder=sat((hit.z-d[2]-6)/11)*upper;
      const show=(1-shoulder)*max(sat((d[2]-z+1)/7),sat((ax-radius+2)/7),sat((y-6)/15),sat((neck[1]-y+1)/9));
      let a=show*sat((10.8*scale-rad)/3.8);
      if(rad<(gestured[j]?18:15)){
       const vx=d[0]-b[0],vy=d[1]-b[1],len=max(3,sqrt(vx*vx+vy*vy));
       const back=-(mx*vx+my*vy)/len,across=(mx*vy-my*vx)/len;
       if(gestured[j]){
        const fan=sat((10-back)/3.9)*sat((15.6-abs(across))/2.6);
        const clear=max(sat((ax-radius-1)/6),sat((-y+neck[1]-6)/4),sat((y-5)/8));
        const reach=11.8+6*sat((len-7)/12);
        a=max(a,show*sat((reach-rad)/2.8)*fan*(.24+.76*clear))
       }
       const occlude=sat((d[2]-z+1)/9)*sat((13-rad)/4)*sat((rad-6)/2.2)*sat((8-back)/4);
       shadow=max(shadow,occlude*.31);
       if(!skin&&gloves!=='Outfit'){
        const long=gloves==='Corrigan',metal=gloves==='Plated'||gloves==='Gilded';
        const reach=long?14:metal?12:10;
        const t=show*sat((reach-back)/1.9)*sat((back-4)/1.6)*sat((8-abs(across))/2.4);
        if(t>cuff){
         cuff=t;
         cuffPos=offset(486+limit(across*1.7,-13,13),80+limit(82-(back/15)*69,16,73))
        }
       }
      }
      if(a>hand){hand=a;palm=gestured[j];handX=mx*sign;handY=my}
     }
     if(!cover)continue;
     if(!visible&&!upper)continue;
     if(visible)section(x,y,arm.lower,low);
     const nearCap=upper*sat((hit.z-low.z-4)/9);
     const fore=visible?sat((scale*(10.5-1.4*low.t)-low.r)/3.1)*(1-nearCap):0;
     const forearm=fore>0&&(fore>=upper||low.z>hit.z+6&&low.t>.14);
     const J=forearm?low:hit;
     const rim=sat((ax-radius+(forearm?4:9))/11),front=max(rim,sat((J.z-z+3)/13));
     const alpha=(forearm?fore:upper)*max(front,sat((neck[1]-y)/7));
     if(forearm&&J.z-z>5)shadow=max(shadow,.22*sat((12-J.r)/3)*sat((J.r-6)/3));
     if(alpha<=armAlpha)continue;
     armAlpha=alpha;
     let v=forearm?(female?177:172)+37*J.t:(female?130:119)+limit(J.u,-.29,1)*(female?44:50);
     let delta=limit(J.side*.93,female?-7:-10,female?7:10)+(forearm?5*J.t:0);
     armKind=plain&&forearm?2:plate?1:0;
     armDim=J.z<z-9? .83:1;
     armLight=lum;
     if(!plate&&!forearm){
      armDim*=.85+.15*sat((13-J.r)/8);
      armLight=min(153,101+.53*(lum-101)+17*sat((11-J.r)/6));
      if(!leather&&!long){
       v=(female?135:130)+limit(J.u,-.23,1)*(female?29:32);
       delta=limit(J.side*.68,-6.6,6.6)-.08*abs(J.side)
      }
     }
     if(plain){
      const sleeve=female?164:160;
      if(!forearm){
       v=min(v,sleeve-1);
       delta=limit(delta,-7.8,7.8)
      }else{
       const fold=J.u*max(.64,min(1.1,arm.length/24))+.032*min(1,(J.side/8)**2);
       const edge=sat((fold+.02)/.22);
       const bare=sat((fold-.185)/.13);
       v=sleeve-6+edge*22+bare*(5+28*J.t);
       delta=limit(J.side*.79,-6.8,6.8)+J.t*6;
       armDim*=.75+.28*bare+.19*(1-edge);
       armLight=116+.54*(lum-116)-2.04*abs(J.side)
      }
     }
     if(chain&&forearm){v=166+53*J.t;delta+=3*J.t}
     armCoord=offset(288+(female?46:44)+delta,limit(v,106,219))
    }
   }
   if(cover){
    if(y>edge-6){
     let nearest=1e4,dy=0,cross=0;
     for(let index=0;index<2;index++){
      const leg=legs[index];
      section(x,y,leg.lower,ank);
      if(y<=leg.b[1]+1)section(x,y,leg.upper,seam);
      const below=y>leg.b[1]+1||ank.r<seam.r;
      const J=below?ank:seam;
      if(J.r<nearest){
       nearest=J.r;
       dy=below?269+min(1.28,max(0,J.u))*68:182+J.t*87;
       cross=limit(J.side*.84,female?-6:-8,female?6:8)
      }
     }
     const v=limit(dy,female?230:226,349);
     const xx=(female?434-.062*(v-230):426-.106*(v-230))+cross;
     fabric(rgba,k,data,offset(xx,v),lum,weight,sleeve,plate?1:.95)
    }
    if(y<edge+2){
     const alpha=sat((edge+2-y)/6);
     const projection=limit(dx/radius,-1,1);
     const shift=side*(1-projection*projection)*.7;
     const twist=(m.roll||0)*limit(dx,-16,16)*1.8;
     const torso=sat((radius+5-ax)/7)*sat((y-neck[1]+6)/7);
     const alt=offset(288+(female?46:44)+limit(dx*.38,-10,10),limit(122+.48*abs(y+30),117,149));
     fabric(rgba,k,data,alt,lum,weight*alpha,sleeve);
     const strength=weight*alpha*torso;
     if(strength>0){
      const front=sat(wrap+projection*spin*.48);
      const a=strength*front;
      if(front<1){
       const sx=(26+ly*7)*limit(projection+shift,-1,1);
       const coord=offset(216+sx,limit(rearY-twist,103,221));
       fabric(rgba,k,data,coord,lum,strength*(1-front)/(1-a),sleeve)
      }
      if(front>0){
       const sx=((female?21:26)+ly*7)*limit(projection-shift,-1,1);
       const coord=offset(72+sx,limit(oy-twist,top,221));
       fabric(rgba,k,data,coord,lum,a,sleeve)
      }
     }
    }
    if(robe&&robe[k+3]){
     const f=robe[k+3]/255;
     const alpha=f+(1-f)*rgba[k+3]/255;
     for(let c=0;c<3;c++)rgba[k+c]+=(robe[k+c]-rgba[k+c])*(f/alpha);
     rgba[k+3]=alpha*255
    }
    if(armAlpha>0)fabric(rgba,k,data,armCoord,armLight,armAlpha*weight,armKind,armDim)
   }
   if(shadow)for(let c=0;c<3;c++)rgba[k+c]*=1-shadow*weight;
   if(cuff)fabric(rgba,k,data,cuffPos,raw,cuff*weight,1);
   if(mitten&&hand>0){
    const z=skin? .73+lum/389:.35+raw/182;
    if(palm){
     const broad=lit*.57+min(183,raw)*.43;
     const light=skin? .58+broad/241:.28+raw/169;
     for(let c=0;c<3;c++)rgba[k+c]+=(light*handColor[c]-rgba[k+c])*hand*weight;
     continue
    }
    if(skin&&src[k+3]&&i>3&&i<w-4&&j>3&&j<h-4){
     const r=max(1,round(.88*u))*4,y=w*r;
     const a=min(src[k-r+3],src[k+r+3]),b=min(src[k-y+3],src[k+y+3]);
     const cover=min(a,b);
     rgba[k+3]-=max(0,rgba[k+3]-cover)*hand*.84
    }
    const off=offset(434+limit(handX*3.24,-22,21),122+limit(handY*3.47,-22,21));
    const blend=sat((data[off+3]-80)/160)*(skin? .67:.54);
    for(let c=0;c<3;c++)rgba[k+c]+=(z*(handColor[c]+(data[off+c]-handColor[c])*blend)-rgba[k+c])*hand*weight
   }
  }
 }
}
// The control sheets still use their reviewed palette masks. New bearings
// use the same ramps and body light with the registered skull, locks and
// near wrist mask in local pixels. Alpha always comes from the painting.
// The compact cut is warmer than the undyed W26 plate used on the road.
// Keep its engraving and original alpha. Protect the cheek, gilt and trim.
function daylight(m,src,out){
 const {w,h,cx,cy,u,head,metal}=m;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const n=y*w+x,i=n*4;
  if(src[i+3]<128)continue;
  const r=src[i],g=src[i+1],b=src[i+2],l=.27*r+.59*g+.14*b;
  const xx=(x-cx)/(16.4*u),yy=(y-cy)/(17.8*u);
  const face=max(head[n]/255,sat((1.36-xx*xx-yy*yy)/.4)*(1-metal[n]/255));
  const a=(1-face)*sat((.53-(r-b)/(r+20))/.19)*sat((l-20)/30);
  if(!a)continue;
  let edge=0;
  for(const j of [i-4,i+4,i-4*w,i+4*w])if(src[j+3]>=180)edge+=g-src[j+1];
  const relief=max(-16,min(20,.136*edge))+(l-85)*.065+5;
  out[i]=r+a*((l-r)*.76+relief);
  out[i+1]=g+a*((l-g)*.8+relief);
  out[i+2]=b+a*((l-b)*.89+relief)
 }
}

function temper(m,src,rgba,finish){
 const values=PaintPalette.table(finish);
 const {w,h,cx,cy,u,head,metal}=m;
 for(let y=0;y<h;y++){
  const yy=(y-cy)/(17.8*u);
  for(let x=0;x<w;x++){
   const n=y*w+x,i=n*4;
   if(!src[i+3])continue;
   const r=src[i],g=src[i+1],b=src[i+2],l=round(.27*r+.59*g+.14*b);
   if(l<=23)continue;
   const xx=(x-cx)/(16.4*u),sq=xx*xx+yy*yy;
   const keep=max(head[n]/255,sat((1.36-sq)/.4)*(1-metal[n]/255));
   const mix=sat((l-23)/27)*(1-keep);
   if(!mix)continue;
   const iron=sat((.58-(r-b)/(r+20))/.16);
   const trim=(1-iron)*sat((l-45)/42)*sat((2*g-r-b+18)/32);
   const a=mix*iron*.88,border=mix*trim*.70,j=l*3;
   rgba[i]=r+(values[j]-r)*a+(1.32*l-r)*border;
   rgba[i+1]=g+(values[j+1]-g)*a+(1.04*l-g)*border;
   rgba[i+2]=b+(values[j+2]-b)*a+(.66*l-b)*border
  }
 }
}
// Preserve all source sampling coordinates. Transparent margins can take
// more than half the memory of a native cell after allowing for a hat.
function pack(pad,pixels){
 const w=pixels.width,h=pixels.height,data=pixels.data;
 let a=w,b=h,c=-1,d=-1;
 for(let y=0;y<h;y++){
  let l=0,r=w-1,k=y*w*4+3;
  while(l<w&&!data[k+4*l])l++;
  if(l===w)continue;
  while(r>l&&!data[k+4*r])r--;
  a=min(a,l);b=min(b,y);c=max(c,r);d=y
 }
 if(c<a)return {frame:pixels,pad,ox:-pad,oy:-pad,cost:w*h*4};
 a=max(0,a-2);b=max(0,b-2);
 const width=min(w-a,c-a+3),height=min(h-b,d-b+3);
 if(width*height>w*h*.84)return {frame:pixels,pad,ox:-pad,oy:-pad,cost:w*h*4};
 const frame=new ImageData(copyGrid(data,w,a,b,width,height).data,width,height);
 return {frame,pad,ox:a-pad,oy:b-pad,cost:width*height*4}
}
function build(q,p,asset){
 const look=asset.look;
 const m=origin(q,p),{w,h,x,y,u}=m;
 const swap=portrait(look),pad=swap?ceil(20*u):0;
 const g=fitMask(w+pad*2,h+pad*2);
 g.drawImage(q.im,x,y,w,h,pad,pad,w,h);
 const source=g.getImageData(pad,pad,w,h),src=source.data;
 makeMask(m,p,src,q.info.action);
 const plated=look.finish!=='Original'&&look.suit==='plate';
 const fitted=!plated?q.im:PaintPalette.image(q.info,q.im,look.finish,true);
 if(fitted!==q.im){g.clearRect(pad,pad,w,h);g.drawImage(fitted,x,y,w,h,pad,pad,w,h)}
 const image=fitted===q.im?new ImageData(src.slice(),w,h):g.getImageData(pad,pad,w,h),rgba=image.data;
 if(plated&&fitted===q.im)temper(m,src,rgba,look.finish);
 if(!plated&&look.suit==='plate')daylight(m,src,rgba);
 dress(m,p,q,asset,src,rgba,swap);
 if(swap)removeHead(m,rgba,src,asset);
 let pic=image;
 if(swap){
  ridges(m,rgba);
  g.putImageData(image,pad,pad);
  pic=stamp(g,m,rgba,asset,pad);
  scraps(m,pic.data,pad)
 }
 return pack(pad,pic)
}
// Fit onto the registered pose. The selected item's grip transform
// must not pull the body off the shoulder it had in the source painting.
const bases=new WeakMap();
function reference(q,p,look){
 const info=q.info,technique=info.guideTechnique||'';
 if(look.item===info.item&&look.off===info.off&&look.power===info.power&&(look.technique||'')===technique)return p;
 let list=bases.get(info);
 if(!list){list=[];bases.set(info,list)}
 return list[p.i]??=Compass.pose(Pigment.setup(info,{technique}),p.i,info.d)
}
function draw(g,q,p,look){
 if(!look||!p||!q?.info||!q.im||!Number.isInteger(p.i)||p.i<0||p.i>=14||preset(look))return false;
 const outfit=key(look),asset=prepared.get(outfit);
 if(!asset||q.info.sex!==look.sex||q.info.action!==look.action||q.info.d!==p.d)return false;
 if(look.suit==='plate'&&look.gloves==='Outfit'&&!portrait(look)&&PaintPalette.supports(q.info))return false;
 const src=q.source;
 if(!rectangle(src,q.im)||!Number.isFinite(q.s)||q.s<.1||q.s>5||!point(q.where)||!point(q.rear)||!point(q.lead)||
     q.visibleR&&!point(q.right)||q.visibleL&&!point(q.left))return false;
 const crop=q.info.rects?.[q.info.pins?.[p.i]?.[1]];
 if(crop&&crop!==src&&(!rectangle(crop,q.im)||src.some((v,i)=>v!==crop[i])))return false;
 const id=[code(q.info),code(q.im),p.i,outfit].join('/');
 let tile=surfaces.get(id);
 if(tile)surfaces.delete(id);
 else{
  if(!supports(q.info,look))return false;
  const pose=reference(q,p,look),seat=pose===p?q:Pigment.seat(q.info,pose);
  tile=build(seat,pose,asset);tile.outfit=outfit;
  if(tile.cost>budget)return false;
  while(bytes+tile.cost>budget&&surfaces.size){
   const first=surfaces.keys().next().value;bytes-=surfaces.get(first).cost;surfaces.delete(first)
  }
  bytes+=tile.cost
 }
 surfaces.set(id,tile);
 const {frame,ox,oy}=tile;
 patchImage(g,frame,q.where[0]+ox*q.s,q.where[1]+oy*q.s,frame.width*q.s,frame.height*q.s);
 return true
}
return {options,supports,prepare,draw,clear,trim,size,preset}
})();

;
// Private Field Art study. Shipped W26/W30 locomotion, fitting metadata and gear identities.
// Source at 78cd6b9981c06a3ffdaa92f4365717068429d554 in game/src, cropped to the W26 body, W30 controls and travel identity.
// Native webp assets keep their packed hashes. See team/Travel.md.
const GaitEngine=(()=>{
'use strict';
const entries={"folio/people/man-dark-bald-none.webp":"cut-heads/dark-bald.webp","folio/people/man-dark-gathered-none.webp":"cut-heads/dark-gathered.webp","folio/people/man-dark-loose-none.webp":"cut-heads/dark-loose.webp","folio/people/man-dark-shaggy-none.webp":"wardrobe/man-dark-shaggy-none.webp","folio/people/man-dark-short-none.webp":"cut-heads/dark-short.webp","folio/people/man-light-bald-none.webp":"cut-heads/light-bald.webp","folio/people/man-light-gathered-none.webp":"cut-heads/light-gathered.webp","folio/people/man-light-loose-none.webp":"cut-heads/light-loose.webp","folio/people/man-light-shaggy-none.webp":"wardrobe/man-light-shaggy-none.webp","folio/people/man-light-short-none.webp":"cut-heads/light-short.webp","folio/people/man-standard-bald-none.webp":"cut-heads/standard-bald.webp","folio/people/man-standard-gathered-none.webp":"cut-heads/standard-gathered.webp","folio/people/man-standard-loose-none.webp":"cut-heads/standard-loose.webp","folio/people/man-standard-shaggy-none.webp":"wardrobe/man-standard-shaggy-none.webp","folio/people/man-standard-short-none.webp":"cut-heads/standard-short.webp","folio/people/woman-dark-bald-none.webp":"wardrobe/woman-dark-bald-none.webp","folio/people/woman-dark-braid-none.webp":"wardrobe/woman-dark-braid-none.webp","folio/people/woman-dark-gathered-none.webp":"wardrobe/woman-dark-gathered-none.webp","folio/people/woman-dark-loose-none.webp":"wardrobe/woman-dark-loose-none.webp","folio/people/woman-dark-shaggy-none.webp":"wardrobe/woman-dark-shaggy-none.webp","folio/people/woman-dark-short-none.webp":"wardrobe/woman-dark-short-none.webp","folio/people/woman-light-bald-none.webp":"wardrobe/woman-light-bald-none.webp","folio/people/woman-light-braid-none.webp":"wardrobe/woman-light-braid-none.webp","folio/people/woman-light-gathered-none.webp":"wardrobe/woman-light-gathered-none.webp","folio/people/woman-light-loose-none.webp":"wardrobe/woman-light-loose-none.webp","folio/people/woman-light-shaggy-none.webp":"wardrobe/woman-light-shaggy-none.webp","folio/people/woman-light-short-none.webp":"wardrobe/woman-light-short-none.webp","folio/people/woman-standard-bald-none.webp":"wardrobe/woman-standard-bald-none.webp","folio/people/woman-standard-braid-none.webp":"wardrobe/woman-standard-braid-none.webp","folio/people/woman-standard-gathered-none.webp":"wardrobe/woman-standard-gathered-none.webp","folio/people/woman-standard-loose-none.webp":"wardrobe/woman-standard-loose-none.webp","folio/people/woman-standard-shaggy-none.webp":"wardrobe/woman-standard-shaggy-none.webp","folio/people/woman-standard-short-none.webp":"wardrobe/woman-standard-short-none.webp","folio/people/man-dark-bald-leather.webp":"wardrobe/man-dark-bald-leather.webp","folio/people/man-dark-gathered-leather.webp":"wardrobe/man-dark-gathered-leather.webp","folio/people/man-dark-loose-leather.webp":"wardrobe/man-dark-loose-leather.webp","folio/people/man-dark-shaggy-leather.webp":"wardrobe/man-dark-shaggy-leather.webp","folio/people/man-dark-short-leather.webp":"wardrobe/man-dark-short-leather.webp","folio/people/man-light-bald-leather.webp":"wardrobe/man-light-bald-leather.webp","folio/people/man-light-gathered-leather.webp":"wardrobe/man-light-gathered-leather.webp","folio/people/man-light-loose-leather.webp":"wardrobe/man-light-loose-leather.webp","folio/people/man-light-shaggy-leather.webp":"wardrobe/man-light-shaggy-leather.webp","folio/people/man-light-short-leather.webp":"wardrobe/man-light-short-leather.webp","folio/people/man-standard-bald-leather.webp":"wardrobe/man-standard-bald-leather.webp","folio/people/man-standard-gathered-leather.webp":"wardrobe/man-standard-gathered-leather.webp","folio/people/man-standard-loose-leather.webp":"wardrobe/man-standard-loose-leather.webp","folio/people/man-standard-shaggy-leather.webp":"wardrobe/man-standard-shaggy-leather.webp","folio/people/man-standard-short-leather.webp":"wardrobe/man-standard-short-leather.webp","folio/people/woman-dark-bald-leather.webp":"wardrobe/woman-dark-bald-leather.webp","folio/people/woman-dark-braid-leather.webp":"wardrobe/woman-dark-braid-leather.webp","folio/people/woman-dark-gathered-leather.webp":"wardrobe/woman-dark-gathered-leather.webp","folio/people/woman-dark-loose-leather.webp":"wardrobe/woman-dark-loose-leather.webp","folio/people/woman-dark-shaggy-leather.webp":"wardrobe/woman-dark-shaggy-leather.webp","folio/people/woman-dark-short-leather.webp":"wardrobe/woman-dark-short-leather.webp","folio/people/woman-light-bald-leather.webp":"wardrobe/woman-light-bald-leather.webp","folio/people/woman-light-braid-leather.webp":"wardrobe/woman-light-braid-leather.webp","folio/people/woman-light-gathered-leather.webp":"wardrobe/woman-light-gathered-leather.webp","folio/people/woman-light-loose-leather.webp":"wardrobe/woman-light-loose-leather.webp","folio/people/woman-light-shaggy-leather.webp":"wardrobe/woman-light-shaggy-leather.webp","folio/people/woman-light-short-leather.webp":"wardrobe/woman-light-short-leather.webp","folio/people/woman-standard-bald-leather.webp":"wardrobe/woman-standard-bald-leather.webp","folio/people/woman-standard-braid-leather.webp":"wardrobe/woman-standard-braid-leather.webp","folio/people/woman-standard-gathered-leather.webp":"wardrobe/woman-standard-gathered-leather.webp","folio/people/woman-standard-loose-leather.webp":"wardrobe/woman-standard-loose-leather.webp","folio/people/woman-standard-shaggy-leather.webp":"wardrobe/woman-standard-shaggy-leather.webp","folio/people/woman-standard-short-leather.webp":"wardrobe/woman-standard-short-leather.webp","folio/people/man-dark-bald-steel.webp":"wardrobe/man-dark-bald-steel.webp","folio/people/man-dark-gathered-steel.webp":"wardrobe/man-dark-gathered-steel.webp","folio/people/man-dark-loose-steel.webp":"wardrobe/man-dark-loose-steel.webp","folio/people/man-dark-shaggy-steel.webp":"wardrobe/man-dark-shaggy-steel.webp","folio/people/man-dark-short-steel.webp":"wardrobe/man-dark-short-steel.webp","folio/people/man-light-bald-steel.webp":"wardrobe/man-light-bald-steel.webp","folio/people/man-light-gathered-steel.webp":"wardrobe/man-light-gathered-steel.webp","folio/people/man-light-loose-steel.webp":"wardrobe/man-light-loose-steel.webp","folio/people/man-light-shaggy-steel.webp":"wardrobe/man-light-shaggy-steel.webp","folio/people/man-light-short-steel.webp":"wardrobe/man-light-short-steel.webp","folio/people/man-standard-bald-steel.webp":"wardrobe/man-standard-bald-steel.webp","folio/people/man-standard-gathered-steel.webp":"wardrobe/man-standard-gathered-steel.webp","folio/people/man-standard-loose-steel.webp":"wardrobe/man-standard-loose-steel.webp","folio/people/man-standard-shaggy-steel.webp":"wardrobe/man-standard-shaggy-steel.webp","folio/people/man-standard-short-steel.webp":"wardrobe/man-standard-short-steel.webp","folio/people/woman-dark-bald-steel.webp":"wardrobe/woman-dark-bald-steel.webp","folio/people/woman-dark-braid-steel.webp":"wardrobe/woman-dark-braid-steel.webp","folio/people/woman-dark-gathered-steel.webp":"wardrobe/woman-dark-gathered-steel.webp","folio/people/woman-dark-loose-steel.webp":"wardrobe/woman-dark-loose-steel.webp","folio/people/woman-dark-shaggy-steel.webp":"wardrobe/woman-dark-shaggy-steel.webp","folio/people/woman-dark-short-steel.webp":"wardrobe/woman-dark-short-steel.webp","folio/people/woman-light-bald-steel.webp":"wardrobe/woman-light-bald-steel.webp","folio/people/woman-light-braid-steel.webp":"wardrobe/woman-light-braid-steel.webp","folio/people/woman-light-gathered-steel.webp":"wardrobe/woman-light-gathered-steel.webp","folio/people/woman-light-loose-steel.webp":"wardrobe/woman-light-loose-steel.webp","folio/people/woman-light-shaggy-steel.webp":"wardrobe/woman-light-shaggy-steel.webp","folio/people/woman-light-short-steel.webp":"wardrobe/woman-light-short-steel.webp","folio/people/woman-standard-bald-steel.webp":"wardrobe/woman-standard-bald-steel.webp","folio/people/woman-standard-braid-steel.webp":"wardrobe/woman-standard-braid-steel.webp","folio/people/woman-standard-gathered-steel.webp":"wardrobe/woman-standard-gathered-steel.webp","folio/people/woman-standard-loose-steel.webp":"wardrobe/woman-standard-loose-steel.webp","folio/people/woman-standard-shaggy-steel.webp":"wardrobe/woman-standard-shaggy-steel.webp","folio/people/woman-standard-short-steel.webp":"wardrobe/woman-standard-short-steel.webp","folio/people/man-dark-bald-wool.webp":"wardrobe/man-dark-bald-wool.webp","folio/people/man-dark-gathered-wool.webp":"wardrobe/man-dark-gathered-wool.webp","folio/people/man-dark-loose-wool.webp":"wardrobe/man-dark-loose-wool.webp","folio/people/man-dark-shaggy-wool.webp":"wardrobe/man-dark-shaggy-wool.webp","folio/people/man-dark-short-wool.webp":"wardrobe/man-dark-short-wool.webp","folio/people/man-light-bald-wool.webp":"wardrobe/man-light-bald-wool.webp","folio/people/man-light-gathered-wool.webp":"wardrobe/man-light-gathered-wool.webp","folio/people/man-light-loose-wool.webp":"wardrobe/man-light-loose-wool.webp","folio/people/man-light-shaggy-wool.webp":"wardrobe/man-light-shaggy-wool.webp","folio/people/man-light-short-wool.webp":"wardrobe/man-light-short-wool.webp","folio/people/man-standard-bald-wool.webp":"wardrobe/man-standard-bald-wool.webp","folio/people/man-standard-gathered-wool.webp":"wardrobe/man-standard-gathered-wool.webp","folio/people/man-standard-loose-wool.webp":"wardrobe/man-standard-loose-wool.webp","folio/people/man-standard-shaggy-wool.webp":"wardrobe/man-standard-shaggy-wool.webp","folio/people/man-standard-short-wool.webp":"wardrobe/man-standard-short-wool.webp","folio/people/woman-dark-bald-wool.webp":"wardrobe/woman-dark-bald-wool.webp","folio/people/woman-dark-braid-wool.webp":"wardrobe/woman-dark-braid-wool.webp","folio/people/woman-dark-gathered-wool.webp":"wardrobe/woman-dark-gathered-wool.webp","folio/people/woman-dark-loose-wool.webp":"wardrobe/woman-dark-loose-wool.webp","folio/people/woman-dark-shaggy-wool.webp":"wardrobe/woman-dark-shaggy-wool.webp","folio/people/woman-dark-short-wool.webp":"wardrobe/woman-dark-short-wool.webp","folio/people/woman-light-bald-wool.webp":"wardrobe/woman-light-bald-wool.webp","folio/people/woman-light-braid-wool.webp":"wardrobe/woman-light-braid-wool.webp","folio/people/woman-light-gathered-wool.webp":"wardrobe/woman-light-gathered-wool.webp","folio/people/woman-light-loose-wool.webp":"wardrobe/woman-light-loose-wool.webp","folio/people/woman-light-shaggy-wool.webp":"wardrobe/woman-light-shaggy-wool.webp","folio/people/woman-light-short-wool.webp":"wardrobe/woman-light-short-wool.webp","folio/people/woman-standard-bald-wool.webp":"wardrobe/woman-standard-bald-wool.webp","folio/people/woman-standard-braid-wool.webp":"wardrobe/woman-standard-braid-wool.webp","folio/people/woman-standard-gathered-wool.webp":"wardrobe/woman-standard-gathered-wool.webp","folio/people/woman-standard-loose-wool.webp":"wardrobe/woman-standard-loose-wool.webp","folio/people/woman-standard-shaggy-wool.webp":"wardrobe/woman-standard-shaggy-wool.webp","folio/people/woman-standard-short-wool.webp":"wardrobe/woman-standard-short-wool.webp","folio/people/man-dark-bald-head-3.webp":"wardrobe/man-dark-bald-head-3.webp","folio/people/man-dark-gathered-head-3.webp":"wardrobe/man-dark-bald-head-3.webp","folio/people/man-dark-loose-head-3.webp":"wardrobe/man-dark-bald-head-3.webp","folio/people/man-dark-shaggy-head-3.webp":"wardrobe/man-dark-bald-head-3.webp","folio/people/man-dark-short-head-3.webp":"wardrobe/man-dark-bald-head-3.webp","folio/people/man-light-bald-head-3.webp":"wardrobe/man-light-bald-head-3.webp","folio/people/man-light-gathered-head-3.webp":"wardrobe/man-light-bald-head-3.webp","folio/people/man-light-loose-head-3.webp":"wardrobe/man-light-bald-head-3.webp","folio/people/man-light-shaggy-head-3.webp":"wardrobe/man-light-bald-head-3.webp","folio/people/man-light-short-head-3.webp":"wardrobe/man-light-bald-head-3.webp","folio/people/man-standard-bald-head-3.webp":"wardrobe/man-standard-bald-head-3.webp","folio/people/man-standard-gathered-head-3.webp":"wardrobe/man-standard-bald-head-3.webp","folio/people/man-standard-loose-head-3.webp":"wardrobe/man-standard-bald-head-3.webp","folio/people/man-standard-shaggy-head-3.webp":"wardrobe/man-standard-bald-head-3.webp","folio/people/man-standard-short-head-3.webp":"wardrobe/man-standard-bald-head-3.webp","folio/people/woman-dark-bald-head-3.webp":"wardrobe/woman-dark-bald-head-3.webp","folio/people/woman-dark-braid-head-3.webp":"wardrobe/woman-dark-bald-head-3.webp","folio/people/woman-dark-gathered-head-3.webp":"wardrobe/woman-dark-bald-head-3.webp","folio/people/woman-dark-loose-head-3.webp":"wardrobe/woman-dark-bald-head-3.webp","folio/people/woman-dark-shaggy-head-3.webp":"wardrobe/woman-dark-bald-head-3.webp","folio/people/woman-dark-short-head-3.webp":"wardrobe/woman-dark-bald-head-3.webp","folio/people/woman-light-bald-head-3.webp":"wardrobe/woman-light-bald-head-3.webp","folio/people/woman-light-braid-head-3.webp":"wardrobe/woman-light-bald-head-3.webp","folio/people/woman-light-gathered-head-3.webp":"wardrobe/woman-light-bald-head-3.webp","folio/people/woman-light-loose-head-3.webp":"wardrobe/woman-light-bald-head-3.webp","folio/people/woman-light-shaggy-head-3.webp":"wardrobe/woman-light-bald-head-3.webp","folio/people/woman-light-short-head-3.webp":"wardrobe/woman-light-bald-head-3.webp","folio/people/woman-standard-bald-head-3.webp":"wardrobe/woman-standard-bald-head-3.webp","folio/people/woman-standard-braid-head-3.webp":"wardrobe/woman-standard-bald-head-3.webp","folio/people/woman-standard-gathered-head-3.webp":"wardrobe/woman-standard-bald-head-3.webp","folio/people/woman-standard-loose-head-3.webp":"wardrobe/woman-standard-bald-head-3.webp","folio/people/woman-standard-shaggy-head-3.webp":"wardrobe/woman-standard-bald-head-3.webp","folio/people/woman-standard-short-head-3.webp":"wardrobe/woman-standard-bald-head-3.webp","folio/people/man-dark-bald-head-1.webp":"wardrobe/man-dark-bald-head-1.webp","folio/people/man-dark-gathered-head-1.webp":"wardrobe/man-dark-bald-head-1.webp","folio/people/man-dark-loose-head-1.webp":"wardrobe/man-dark-bald-head-1.webp","folio/people/man-dark-shaggy-head-1.webp":"wardrobe/man-dark-bald-head-1.webp","folio/people/man-dark-short-head-1.webp":"wardrobe/man-dark-bald-head-1.webp","folio/people/man-light-bald-head-1.webp":"wardrobe/man-light-bald-head-1.webp","folio/people/man-light-gathered-head-1.webp":"wardrobe/man-light-bald-head-1.webp","folio/people/man-light-loose-head-1.webp":"wardrobe/man-light-bald-head-1.webp","folio/people/man-light-shaggy-head-1.webp":"wardrobe/man-light-bald-head-1.webp","folio/people/man-light-short-head-1.webp":"wardrobe/man-light-bald-head-1.webp","folio/people/man-standard-bald-head-1.webp":"wardrobe/man-standard-bald-head-1.webp","folio/people/man-standard-gathered-head-1.webp":"wardrobe/man-standard-bald-head-1.webp","folio/people/man-standard-loose-head-1.webp":"wardrobe/man-standard-bald-head-1.webp","folio/people/man-standard-shaggy-head-1.webp":"wardrobe/man-standard-bald-head-1.webp","folio/people/man-standard-short-head-1.webp":"wardrobe/man-standard-bald-head-1.webp","folio/people/woman-dark-bald-head-1.webp":"wardrobe/woman-dark-bald-head-1.webp","folio/people/woman-dark-braid-head-1.webp":"wardrobe/woman-dark-bald-head-1.webp","folio/people/woman-dark-gathered-head-1.webp":"wardrobe/woman-dark-bald-head-1.webp","folio/people/woman-dark-loose-head-1.webp":"wardrobe/woman-dark-bald-head-1.webp","folio/people/woman-dark-shaggy-head-1.webp":"wardrobe/woman-dark-bald-head-1.webp","folio/people/woman-dark-short-head-1.webp":"wardrobe/woman-dark-bald-head-1.webp","folio/people/woman-light-bald-head-1.webp":"wardrobe/woman-light-bald-head-1.webp","folio/people/woman-light-braid-head-1.webp":"wardrobe/woman-light-bald-head-1.webp","folio/people/woman-light-gathered-head-1.webp":"wardrobe/woman-light-bald-head-1.webp","folio/people/woman-light-loose-head-1.webp":"wardrobe/woman-light-bald-head-1.webp","folio/people/woman-light-shaggy-head-1.webp":"wardrobe/woman-light-bald-head-1.webp","folio/people/woman-light-short-head-1.webp":"wardrobe/woman-light-bald-head-1.webp","folio/people/woman-standard-bald-head-1.webp":"wardrobe/woman-standard-bald-head-1.webp","folio/people/woman-standard-braid-head-1.webp":"wardrobe/woman-standard-bald-head-1.webp","folio/people/woman-standard-gathered-head-1.webp":"wardrobe/woman-standard-bald-head-1.webp","folio/people/woman-standard-loose-head-1.webp":"wardrobe/woman-standard-bald-head-1.webp","folio/people/woman-standard-shaggy-head-1.webp":"wardrobe/woman-standard-bald-head-1.webp","folio/people/woman-standard-short-head-1.webp":"wardrobe/woman-standard-bald-head-1.webp","folio/people/man-dark-bald-head-4.webp":"wardrobe/man-dark-bald-head-4.webp","folio/people/man-dark-gathered-head-4.webp":"wardrobe/man-dark-gathered-head-4.webp","folio/people/man-dark-loose-head-4.webp":"wardrobe/man-dark-loose-head-4.webp","folio/people/man-dark-shaggy-head-4.webp":"wardrobe/man-dark-shaggy-head-4.webp","folio/people/man-dark-short-head-4.webp":"wardrobe/man-dark-short-head-4.webp","folio/people/man-light-bald-head-4.webp":"wardrobe/man-light-bald-head-4.webp","folio/people/man-light-gathered-head-4.webp":"wardrobe/man-light-gathered-head-4.webp","folio/people/man-light-loose-head-4.webp":"wardrobe/man-light-loose-head-4.webp","folio/people/man-light-shaggy-head-4.webp":"wardrobe/man-light-shaggy-head-4.webp","folio/people/man-light-short-head-4.webp":"wardrobe/man-light-short-head-4.webp","folio/people/man-standard-bald-head-4.webp":"wardrobe/man-standard-bald-head-4.webp","folio/people/man-standard-gathered-head-4.webp":"wardrobe/man-standard-gathered-head-4.webp","folio/people/man-standard-loose-head-4.webp":"wardrobe/man-standard-loose-head-4.webp","folio/people/man-standard-shaggy-head-4.webp":"wardrobe/man-standard-shaggy-head-4.webp","folio/people/man-standard-short-head-4.webp":"wardrobe/man-standard-short-head-4.webp","folio/people/woman-dark-bald-head-4.webp":"wardrobe/woman-dark-bald-head-4.webp","folio/people/woman-dark-braid-head-4.webp":"wardrobe/woman-dark-braid-head-4.webp","folio/people/woman-dark-gathered-head-4.webp":"wardrobe/woman-dark-gathered-head-4.webp","folio/people/woman-dark-loose-head-4.webp":"wardrobe/woman-dark-loose-head-4.webp","folio/people/woman-dark-shaggy-head-4.webp":"wardrobe/woman-dark-shaggy-head-4.webp","folio/people/woman-dark-short-head-4.webp":"wardrobe/woman-dark-short-head-4.webp","folio/people/woman-light-bald-head-4.webp":"wardrobe/woman-light-bald-head-4.webp","folio/people/woman-light-braid-head-4.webp":"wardrobe/woman-light-braid-head-4.webp","folio/people/woman-light-gathered-head-4.webp":"wardrobe/woman-light-gathered-head-4.webp","folio/people/woman-light-loose-head-4.webp":"wardrobe/woman-light-loose-head-4.webp","folio/people/woman-light-shaggy-head-4.webp":"wardrobe/woman-light-shaggy-head-4.webp","folio/people/woman-light-short-head-4.webp":"wardrobe/woman-light-short-head-4.webp","folio/people/woman-standard-bald-head-4.webp":"wardrobe/woman-standard-bald-head-4.webp","folio/people/woman-standard-braid-head-4.webp":"wardrobe/woman-standard-braid-head-4.webp","folio/people/woman-standard-gathered-head-4.webp":"wardrobe/woman-standard-gathered-head-4.webp","folio/people/woman-standard-loose-head-4.webp":"wardrobe/woman-standard-loose-head-4.webp","folio/people/woman-standard-shaggy-head-4.webp":"wardrobe/woman-standard-shaggy-head-4.webp","folio/people/woman-standard-short-head-4.webp":"wardrobe/woman-standard-short-head-4.webp","folio/people/man-dark-bald-head-5.webp":"wardrobe/man-dark-bald-head-5.webp","folio/people/man-dark-gathered-head-5.webp":"wardrobe/man-dark-gathered-head-5.webp","folio/people/man-dark-loose-head-5.webp":"wardrobe/man-dark-loose-head-5.webp","folio/people/man-dark-shaggy-head-5.webp":"wardrobe/man-dark-shaggy-head-5.webp","folio/people/man-dark-short-head-5.webp":"wardrobe/man-dark-short-head-5.webp","folio/people/man-light-bald-head-5.webp":"wardrobe/man-light-bald-head-5.webp","folio/people/man-light-gathered-head-5.webp":"wardrobe/man-light-gathered-head-5.webp","folio/people/man-light-loose-head-5.webp":"wardrobe/man-light-loose-head-5.webp","folio/people/man-light-shaggy-head-5.webp":"wardrobe/man-light-shaggy-head-5.webp","folio/people/man-light-short-head-5.webp":"wardrobe/man-light-short-head-5.webp","folio/people/man-standard-bald-head-5.webp":"wardrobe/man-standard-bald-head-5.webp","folio/people/man-standard-gathered-head-5.webp":"wardrobe/man-standard-gathered-head-5.webp","folio/people/man-standard-loose-head-5.webp":"wardrobe/man-standard-loose-head-5.webp","folio/people/man-standard-shaggy-head-5.webp":"wardrobe/man-standard-shaggy-head-5.webp","folio/people/man-standard-short-head-5.webp":"wardrobe/man-standard-short-head-5.webp","folio/people/woman-dark-bald-head-5.webp":"wardrobe/woman-dark-bald-head-5.webp","folio/people/woman-dark-braid-head-5.webp":"wardrobe/woman-dark-braid-head-5.webp","folio/people/woman-dark-gathered-head-5.webp":"wardrobe/woman-dark-gathered-head-5.webp","folio/people/woman-dark-loose-head-5.webp":"wardrobe/woman-dark-loose-head-5.webp","folio/people/woman-dark-shaggy-head-5.webp":"wardrobe/woman-dark-shaggy-head-5.webp","folio/people/woman-dark-short-head-5.webp":"wardrobe/woman-dark-short-head-5.webp","folio/people/woman-light-bald-head-5.webp":"wardrobe/woman-light-bald-head-5.webp","folio/people/woman-light-braid-head-5.webp":"wardrobe/woman-light-braid-head-5.webp","folio/people/woman-light-gathered-head-5.webp":"wardrobe/woman-light-gathered-head-5.webp","folio/people/woman-light-loose-head-5.webp":"wardrobe/woman-light-loose-head-5.webp","folio/people/woman-light-shaggy-head-5.webp":"wardrobe/woman-light-shaggy-head-5.webp","folio/people/woman-light-short-head-5.webp":"wardrobe/woman-light-short-head-5.webp","folio/people/woman-standard-bald-head-5.webp":"wardrobe/woman-standard-bald-head-5.webp","folio/people/woman-standard-braid-head-5.webp":"wardrobe/woman-standard-braid-head-5.webp","folio/people/woman-standard-gathered-head-5.webp":"wardrobe/woman-standard-gathered-head-5.webp","folio/people/woman-standard-loose-head-5.webp":"wardrobe/woman-standard-loose-head-5.webp","folio/people/woman-standard-shaggy-head-5.webp":"wardrobe/woman-standard-shaggy-head-5.webp","folio/people/woman-standard-short-head-5.webp":"wardrobe/woman-standard-short-head-5.webp","folio/people/man-dark-bald-dojo-8.webp":"wardrobe/man-dark-bald-dojo-8.webp","folio/people/man-dark-gathered-dojo-8.webp":"wardrobe/man-dark-gathered-dojo-8.webp","folio/people/man-dark-loose-dojo-8.webp":"wardrobe/man-dark-loose-dojo-8.webp","folio/people/man-dark-shaggy-dojo-8.webp":"wardrobe/man-dark-shaggy-dojo-8.webp","folio/people/man-dark-short-dojo-8.webp":"wardrobe/man-dark-short-dojo-8.webp","folio/people/man-light-bald-dojo-8.webp":"wardrobe/man-light-bald-dojo-8.webp","folio/people/man-light-gathered-dojo-8.webp":"wardrobe/man-light-gathered-dojo-8.webp","folio/people/man-light-loose-dojo-8.webp":"wardrobe/man-light-loose-dojo-8.webp","folio/people/man-light-shaggy-dojo-8.webp":"wardrobe/man-light-shaggy-dojo-8.webp","folio/people/man-light-short-dojo-8.webp":"wardrobe/man-light-short-dojo-8.webp","folio/people/man-standard-bald-dojo-8.webp":"wardrobe/man-standard-bald-dojo-8.webp","folio/people/man-standard-gathered-dojo-8.webp":"wardrobe/man-standard-gathered-dojo-8.webp","folio/people/man-standard-loose-dojo-8.webp":"wardrobe/man-standard-loose-dojo-8.webp","folio/people/man-standard-shaggy-dojo-8.webp":"wardrobe/man-standard-shaggy-dojo-8.webp","folio/people/man-standard-short-dojo-8.webp":"wardrobe/man-standard-short-dojo-8.webp","folio/people/woman-dark-bald-dojo-8.webp":"wardrobe/woman-dark-bald-dojo-8.webp","folio/people/woman-dark-braid-dojo-8.webp":"wardrobe/woman-dark-braid-dojo-8.webp","folio/people/woman-dark-gathered-dojo-8.webp":"wardrobe/woman-dark-gathered-dojo-8.webp","folio/people/woman-dark-loose-dojo-8.webp":"wardrobe/woman-dark-loose-dojo-8.webp","folio/people/woman-dark-shaggy-dojo-8.webp":"wardrobe/woman-dark-shaggy-dojo-8.webp","folio/people/woman-dark-short-dojo-8.webp":"wardrobe/woman-dark-short-dojo-8.webp","folio/people/woman-light-bald-dojo-8.webp":"wardrobe/woman-light-bald-dojo-8.webp","folio/people/woman-light-braid-dojo-8.webp":"wardrobe/woman-light-braid-dojo-8.webp","folio/people/woman-light-gathered-dojo-8.webp":"wardrobe/woman-light-gathered-dojo-8.webp","folio/people/woman-light-loose-dojo-8.webp":"wardrobe/woman-light-loose-dojo-8.webp","folio/people/woman-light-shaggy-dojo-8.webp":"wardrobe/woman-light-shaggy-dojo-8.webp","folio/people/woman-light-short-dojo-8.webp":"wardrobe/woman-light-short-dojo-8.webp","folio/people/woman-standard-bald-dojo-8.webp":"wardrobe/woman-standard-bald-dojo-8.webp","folio/people/woman-standard-braid-dojo-8.webp":"wardrobe/woman-standard-braid-dojo-8.webp","folio/people/woman-standard-gathered-dojo-8.webp":"wardrobe/woman-standard-gathered-dojo-8.webp","folio/people/woman-standard-loose-dojo-8.webp":"wardrobe/woman-standard-loose-dojo-8.webp","folio/people/woman-standard-shaggy-dojo-8.webp":"wardrobe/woman-standard-shaggy-dojo-8.webp","folio/people/woman-standard-short-dojo-8.webp":"wardrobe/woman-standard-short-dojo-8.webp","folio/cloth/tunic-m1.webp":"field/travel/clothing/cloth/tunic-m1.webp","folio/cloth/tunic-m2.webp":"field/travel/clothing/cloth/tunic-m2.webp","folio/cloth/tunic-w1.webp":"field/travel/clothing/cloth/tunic-w1.webp","folio/cloth/tunic-w2.webp":"field/travel/clothing/cloth/tunic-w2.webp","folio/cloth/leather-m1.webp":"field/travel/armor/cloth/leather-m1.webp","folio/cloth/leather-m2.webp":"field/travel/armor/cloth/leather-m2.webp","folio/cloth/leather-w1.webp":"field/travel/armor/cloth/leather-w1.webp","folio/cloth/leather-w2.webp":"field/travel/armor/cloth/leather-w2.webp","folio/cloth/chain-m1.webp":"field/travel/armor/cloth/chain-m1.webp","folio/cloth/chain-m2.webp":"field/travel/armor/cloth/chain-m2.webp","folio/cloth/chain-w1.webp":"field/travel/armor/cloth/chain-w1.webp","folio/cloth/chain-w2.webp":"field/travel/armor/cloth/chain-w2.webp","folio/cloth/sunburst-m1.webp":"field/travel/armor/cloth/sunburst-m1.webp","folio/cloth/sunburst-m2.webp":"field/travel/armor/cloth/sunburst-m2.webp","folio/cloth/sunburst-w1.webp":"field/travel/armor/cloth/sunburst-w1.webp","folio/cloth/sunburst-w2.webp":"field/travel/armor/cloth/sunburst-w2.webp","folio/cloth/studded-m1.webp":"field/travel/armor/cloth/studded-m1.webp","folio/cloth/studded-m2.webp":"field/travel/armor/cloth/studded-m2.webp","folio/cloth/studded-w1.webp":"field/travel/armor/cloth/studded-w1.webp","folio/cloth/studded-w2.webp":"field/travel/armor/cloth/studded-w2.webp","folio/cloth/milanese-m1.webp":"field/travel/armor/cloth/milanese-m1.webp","folio/cloth/milanese-m2.webp":"field/travel/armor/cloth/milanese-m2.webp","folio/cloth/milanese-w1.webp":"field/travel/armor/cloth/milanese-w1.webp","folio/cloth/milanese-w2.webp":"field/travel/armor/cloth/milanese-w2.webp","folio/cloth/gothic-m1.webp":"field/travel/armor/cloth/gothic-m1.webp","folio/cloth/gothic-m2.webp":"field/travel/armor/cloth/gothic-m2.webp","folio/cloth/gothic-w1.webp":"field/travel/armor/cloth/gothic-w1.webp","folio/cloth/gothic-w2.webp":"field/travel/armor/cloth/gothic-w2.webp","folio/cloth/work-m1.webp":"field/travel/clothing/cloth/work-m1.webp","folio/cloth/work-m2.webp":"field/travel/clothing/cloth/work-m2.webp","folio/cloth/work-w1.webp":"field/travel/clothing/cloth/work-w1.webp","folio/cloth/work-w2.webp":"field/travel/clothing/cloth/work-w2.webp","folio/cloth/courier-m1.webp":"field/travel/clothing/cloth/courier-m1.webp","folio/cloth/courier-m2.webp":"field/travel/clothing/cloth/courier-m2.webp","folio/cloth/courier-w1.webp":"field/travel/clothing/cloth/courier-w1.webp","folio/cloth/courier-w2.webp":"field/travel/clothing/cloth/courier-w2.webp","folio/cloth/embroidered-m1.webp":"field/travel/clothing/cloth/embroidered-m1.webp","folio/cloth/embroidered-m2.webp":"field/travel/clothing/cloth/embroidered-m2.webp","folio/cloth/embroidered-w1.webp":"field/travel/clothing/cloth/embroidered-w1.webp","folio/cloth/embroidered-w2.webp":"field/travel/clothing/cloth/embroidered-w2.webp","folio/cloth/plate-m1.webp":"field/travel/armor/cloth/plate-m1.webp","folio/cloth/plate-m2.webp":"field/travel/armor/cloth/plate-m2.webp","folio/cloth/plate-w1.webp":"field/travel/armor/cloth/plate-w1.webp","folio/cloth/plate-w2.webp":"field/travel/armor/cloth/plate-w2.webp","folio/cloth/robe-m1.webp":"field/travel/clothing/cloth/robe-m1.webp","folio/cloth/robe-m2.webp":"field/travel/clothing/cloth/robe-m2.webp","folio/cloth/robe-w1.webp":"field/travel/clothing/cloth/robe-w1.webp","folio/cloth/robe-w2.webp":"field/travel/clothing/cloth/robe-w2.webp","folio/cloth/hood-m1.webp":"field/travel/clothing/cloth/hood-m1.webp","folio/cloth/hood-m2.webp":"field/travel/clothing/cloth/hood-m2.webp","folio/cloth/hood-w1.webp":"field/travel/clothing/cloth/hood-w1.webp","folio/cloth/hood-w2.webp":"field/travel/clothing/cloth/hood-w2.webp","folio/cloth/death-m1.webp":"field/travel/clothing/cloth/death-m1.webp","folio/cloth/death-m2.webp":"field/travel/clothing/cloth/death-m2.webp","folio/cloth/death-w1.webp":"field/travel/clothing/cloth/death-w1.webp","folio/cloth/death-w2.webp":"field/travel/clothing/cloth/death-w2.webp"};
const records={"cloth":[{"body":"Man","key":"tunic","action":"Walk","file":"tunic-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3740},{"body":"Man","key":"tunic","action":"Run","file":"tunic-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3741},{"body":"Woman","key":"tunic","action":"Walk","file":"tunic-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3745},{"body":"Woman","key":"tunic","action":"Run","file":"tunic-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3746},{"body":"Man","key":"leather","action":"Walk","file":"leather-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3750},{"body":"Man","key":"leather","action":"Run","file":"leather-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3751},{"body":"Woman","key":"leather","action":"Walk","file":"leather-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3755},{"body":"Woman","key":"leather","action":"Run","file":"leather-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3756},{"body":"Man","key":"chain","action":"Walk","file":"chain-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3760},{"body":"Man","key":"chain","action":"Run","file":"chain-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3761},{"body":"Woman","key":"chain","action":"Walk","file":"chain-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3765},{"body":"Woman","key":"chain","action":"Run","file":"chain-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3766},{"body":"Man","key":"sunburst","action":"Walk","file":"sunburst-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3770},{"body":"Man","key":"sunburst","action":"Run","file":"sunburst-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3771},{"body":"Woman","key":"sunburst","action":"Walk","file":"sunburst-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3775},{"body":"Woman","key":"sunburst","action":"Run","file":"sunburst-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3776},{"body":"Man","key":"studded","action":"Walk","file":"studded-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3780},{"body":"Man","key":"studded","action":"Run","file":"studded-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3781},{"body":"Woman","key":"studded","action":"Walk","file":"studded-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3785},{"body":"Woman","key":"studded","action":"Run","file":"studded-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3786},{"body":"Man","key":"milanese","action":"Walk","file":"milanese-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3790},{"body":"Man","key":"milanese","action":"Run","file":"milanese-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3791},{"body":"Woman","key":"milanese","action":"Walk","file":"milanese-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3795},{"body":"Woman","key":"milanese","action":"Run","file":"milanese-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3796},{"body":"Man","key":"gothic","action":"Walk","file":"gothic-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3800},{"body":"Man","key":"gothic","action":"Run","file":"gothic-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3801},{"body":"Woman","key":"gothic","action":"Walk","file":"gothic-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3805},{"body":"Woman","key":"gothic","action":"Run","file":"gothic-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3806},{"body":"Man","key":"work","action":"Walk","file":"work-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3810},{"body":"Man","key":"work","action":"Run","file":"work-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3811},{"body":"Woman","key":"work","action":"Walk","file":"work-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3815},{"body":"Woman","key":"work","action":"Run","file":"work-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3816},{"body":"Man","key":"courier","action":"Walk","file":"courier-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3820},{"body":"Man","key":"courier","action":"Run","file":"courier-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3821},{"body":"Woman","key":"courier","action":"Walk","file":"courier-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3825},{"body":"Woman","key":"courier","action":"Run","file":"courier-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3826},{"body":"Man","key":"embroidered","action":"Walk","file":"embroidered-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3830},{"body":"Man","key":"embroidered","action":"Run","file":"embroidered-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3831},{"body":"Woman","key":"embroidered","action":"Walk","file":"embroidered-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3835},{"body":"Woman","key":"embroidered","action":"Run","file":"embroidered-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3836},{"body":"Man","key":"plate","action":"Walk","file":"plate-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3840},{"body":"Man","key":"plate","action":"Run","file":"plate-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3841},{"body":"Woman","key":"plate","action":"Walk","file":"plate-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3845},{"body":"Woman","key":"plate","action":"Run","file":"plate-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3846},{"body":"Man","key":"knight","action":"Walk","file":"plate-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3850},{"body":"Man","key":"knight","action":"Run","file":"plate-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3851},{"body":"Woman","key":"knight","action":"Walk","file":"plate-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3855},{"body":"Woman","key":"knight","action":"Run","file":"plate-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3856},{"body":"Man","key":"robe","action":"Walk","file":"robe-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3860},{"body":"Man","key":"robe","action":"Run","file":"robe-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3861},{"body":"Woman","key":"robe","action":"Walk","file":"robe-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3865},{"body":"Woman","key":"robe","action":"Run","file":"robe-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3866},{"body":"Man","key":"hood","action":"Walk","file":"hood-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3870},{"body":"Man","key":"hood","action":"Run","file":"hood-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3871},{"body":"Woman","key":"hood","action":"Walk","file":"hood-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3875},{"body":"Woman","key":"hood","action":"Run","file":"hood-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3876},{"body":"Man","key":"death","action":"Walk","file":"death-m1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3880},{"body":"Man","key":"death","action":"Run","file":"death-m2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3881},{"body":"Woman","key":"death","action":"Walk","file":"death-w1.webp","width":224,"height":272,"frames":12,"cols":6,"layout":"gait","n":3885},{"body":"Woman","key":"death","action":"Run","file":"death-w2.webp","width":224,"height":272,"frames":14,"cols":7,"layout":"gait","n":3886}],"contact":{"walkS":[[[[104.348,214.319],[100.209,224.756],[98.598,227.592]],[[118.781,196.138],[124.473,214.655],[126.956,220.888]]],[[[104.391,206.549],[100.158,216.885],[98.529,219.743]],[[119.779,225.038],[127.133,233.504],[130.203,235.454]]],[[[104.643,198.593],[100.103,209.666],[98.369,212.635]],[[124.503,236.08],[130.474,232.974],[132.834,229.983]]],[[[105.384,184.93],[99.953,200.446],[97.811,203.942]],[[123.441,236.61],[127.071,243.718],[128.497,244.401]]],[[[107.13,169.315],[100.599,189.98],[96.878,196.327]],[[123.326,230.047],[126.982,240.715],[128.419,243.389]]],[[[108.947,171.51],[99.973,191.121],[96.023,198.614]],[[123.378,222.423],[127.043,233.091],[128.484,235.725]]],[[[108.748,191.309],[101.943,210.599],[98.989,217.193]],[[123.371,214.939],[127.077,225.602],[128.534,228.301]]],[[[106.603,217.325],[99.792,227.834],[96.984,230.485]],[[123.279,207.264],[126.849,217.937],[128.253,220.704]]],[[[104.046,235.951],[98.62,236.808],[96.436,235.528]],[[123.017,198.751],[126.518,210.126],[127.878,213.045]]],[[[104.115,236.332],[99.754,243.179],[98.083,243.56]],[[122.34,184.414],[126.403,200.5],[127.963,203.924]]],[[[104.299,229.431],[100.205,239.878],[98.612,242.557]],[[119.645,167.233],[124.583,187.947],[127.28,195.274]]],[[[104.329,221.923],[100.23,232.326],[98.635,235.029]],[[118.198,171.669],[123.78,192.497],[126.318,200.558]]]],"walkSE":[[[[103.954,217.571],[116.191,226.33],[120.89,228.527]],[[107.099,195.749],[123.586,209.672],[130.785,213.9]]],[[[93.316,211.994],[105.471,220.689],[110.159,222.914]],[[134.459,218.776],[153.991,221.674],[161.586,221.414]]],[[[82.702,206.184],[94.596,215.734],[99.21,218.107]],[[158.091,223.944],[173.815,216.345],[179.109,211.769]]],[[[70.679,194.859],[81.132,209.334],[85.443,212.381]],[[149.78,226.416],[167.183,229.168],[173.574,228.232]]],[[[70.015,179.019],[71.037,200.825],[73.311,207.471]],[[139.429,222.02],[157.101,228.271],[163.954,229.229]]],[[[82.661,178.218],[81.133,200.005],[81.676,208.203]],[[128.796,216.588],[146.474,222.835],[153.323,223.753]]],[[[99.575,194.556],[106.276,213.867],[109.311,220.445]],[[118.114,211.317],[135.816,217.547],[142.683,218.522]]],[[[122.64,216.239],[132.499,226.117],[136.118,228.6]],[[107.294,205.902],[124.916,212.187],[131.761,213.245]]],[[[139.931,231.813],[149.343,231.845],[152.343,230.397]],[[96.122,199.758],[113.692,206.769],[120.532,207.989]]],[[[135.601,233.077],[147.356,238.393],[151.434,238.275]],[[82.822,188.315],[99.897,200.023],[106.908,201.672]]],[[[125.289,228.274],[137.563,237.027],[142.255,239.063]],[[79.259,172.43],[87.69,190.376],[94.312,195.772]]],[[[114.639,222.965],[126.909,231.676],[131.603,233.737]],[[89.159,175.116],[99.305,192.687],[104.718,199.101]]]],"walkE":[[[[108.273,220.009],[129.717,221.793],[137.974,221.306]],[[98.287,199.604],[115.912,206.463],[123.61,207.605]]],[[[93.185,219.761],[114.61,221.501],[122.868,221.045]],[[135.983,209.158],[156.251,203.812],[163.921,200.391]]],[[[77.924,219.31],[99.285,221.972],[107.543,221.679]],[[164.68,203.488],[180.945,189.264],[186.072,182.529]]],[[[60.179,214.149],[80.393,222.273],[88.632,222.721]],[[153.989,209.895],[174.969,204.698],[182.582,200.862]]],[[[57.495,199.003],[65.471,218.945],[72.407,223.684]],[[139.465,210.651],[160.801,208.824],[169.055,206.652]]],[[[73.562,192.255],[80.375,212.948],[85.093,220.056]],[[124.376,210.546],[145.71,208.714],[153.955,206.506]]],[[[97.681,200.095],[113.962,214.646],[121.207,219.095]],[[109.276,210.615],[130.603,208.762],[138.859,206.604]]],[[[132.445,209.801],[153.198,213.339],[161.124,213.43]],[[94.065,210.591],[115.416,208.805],[123.694,206.73]]],[[[159.454,216.201],[178.191,210.403],[184.618,207.002]],[[78.528,209.978],[99.875,208.93],[108.188,207.011]]],[[[153.261,219.643],[174.246,218.178],[181.686,215.675]],[[60.396,205.046],[80.481,209.058],[88.836,207.524]]],[[[138.494,220.035],[159.947,221.803],[168.175,221.163]],[[58.052,190.384],[65.037,205.137],[71.706,207.781]]],[[[123.403,220.057],[144.854,221.784],[153.088,221.168]],[[73.5,187.82],[82.266,201.474],[87.384,205.707]]]],"walkNE":[[[[114.775,220.206],[132.866,213.802],[139.843,210.16]],[[97.509,205.445],[105.946,206.906],[109.634,205.69]]],[[[104.076,225.298],[122.219,218.844],[129.21,215.23]],[[123.458,201.818],[132.59,190.383],[135.842,184.7]]],[[[93.107,230.28],[111.422,224.726],[118.487,221.259]],[[140.409,186.694],[147.688,167.594],[149.645,159.392]]],[[[80.035,231.502],[98.169,231.684],[105.51,228.905]],[[133.601,196.725],[145.869,184.642],[150.244,178.323]]],[[[76.903,217.56],[87.161,233.726],[94.696,235.467]],[[123.412,202.6],[135.914,193.764],[140.733,188.885]]],[[[86.978,205.398],[98.142,222.367],[104.272,227.229]],[[112.706,207.837],[125.2,198.998],[130.011,194.086]]],[[[104.175,204.681],[120.498,212.48],[127.711,213.934]],[[102.033,213.244],[114.493,204.392],[119.301,199.53]]],[[[130.274,201.782],[149.764,196.985],[157.354,193.863]],[[91.343,218.584],[103.916,209.771],[108.776,204.976]]],[[[151.179,198.259],[168.265,185.041],[174.354,179.048]],[[80.542,223.426],[93.161,215.342],[98.077,210.684]]],[[[146.752,203.901],[164.674,194.378],[171.116,189]],[[68.199,224.805],[79.528,222.311],[84.333,218.052]]],[[[136.179,209.54],[154.244,203.123],[161.189,199.341]],[[68.447,210.577],[69.895,223.583],[72.703,224.265]]],[[[125.487,214.902],[143.554,208.445],[150.504,204.684]],[[80.394,202.339],[82.646,213.712],[84.469,216.507]]]],"walkN":[[[[119.652,218.046],[123.791,207.039],[125.402,201.618]],[[105.219,209.851],[99.527,210.743],[97.044,209.277]]],[[[119.609,225.364],[123.842,214.275],[125.471,208.876]],[[104.221,201.056],[96.867,189.253],[93.797,183.532]]],[[[119.357,232.669],[123.897,222.381],[125.631,217.092]],[[99.497,183.4],[93.526,164.029],[91.166,155.91]]],[[[118.616,236.752],[124.047,232.053],[126.189,227.31]],[[100.559,194.621],[96.929,180.749],[95.503,173.819]]],[[[116.87,223.82],[123.401,236.509],[127.122,235.919]],[[100.674,202.582],[97.018,191.914],[95.581,186.335]]],[[[115.053,209.948],[124.027,222.747],[127.977,225.521]],[[100.622,210.047],[96.957,199.38],[95.516,193.77]]],[[[115.252,205.629],[122.057,208.637],[125.011,207.986]],[[100.629,217.663],[96.923,206.999],[95.466,201.442]]],[[[117.397,196.879],[124.208,186.635],[127.016,181.36]],[[100.721,225.198],[97.151,214.521],[95.747,209.01]]],[[[119.954,188.497],[125.38,170.617],[127.564,162.911]],[[100.983,232.223],[97.482,222.251],[96.122,216.856]]],[[[119.885,195.07],[124.246,180.932],[125.917,173.874]],[[101.66,236.018],[97.597,232.019],[96.037,227.088]]],[[[119.701,202.937],[123.795,191.932],[125.388,186.381]],[[104.355,221.181],[99.417,234.91],[96.72,235.568]]],[[[119.671,210.52],[123.77,199.472],[125.365,193.941]],[[105.802,210.168],[100.22,222.231],[97.682,225.175]]]],"runS":[[[[111.176,210.601],[105.897,220.969],[103.845,224.65]],[[119.235,149.554],[125.579,167.725],[128.153,175.174]]],[[[111.342,198.354],[105.935,209.716],[103.849,213.26]],[[123.663,172.72],[128.45,193.464],[130.333,201.606]]],[[[112.015,178.69],[106.95,197.295],[104.778,199.836]],[[124.215,198.777],[128.206,212.999],[129.752,218.35]]],[[[109.717,158.83],[105.697,180.215],[103.542,187.819]],[[120.383,220.245],[123.513,224.655],[124.766,225.573]]],[[[109.764,142.559],[103.394,161.628],[100.472,169.599]],[[115.817,232.93],[117.033,231.072],[117.835,229.152]]],[[[108.999,139.728],[101.135,155.06],[97.608,162.278]],[[115.149,232.744],[118.383,237.21],[119.992,236.841]]],[[[105.099,146.552],[99.461,162.028],[96.9,169.588]],[[115.143,222.198],[118.61,232.791],[119.976,236.642]]],[[[100.381,164.467],[97.073,185.34],[95.712,193.771]],[[115.024,210.76],[118.905,221.315],[120.431,224.964]]],[[[99.337,189.334],[98.509,209.296],[98.215,216.246]],[[114.703,198.504],[118.655,209.155],[120.208,212.608]]],[[[103.551,214.861],[101.964,226.716],[101.24,229.816]],[[114.268,177.859],[119.042,196.996],[121.124,201.165]]],[[[108.396,229.44],[106.289,232.222],[105.113,231.433]],[[112.531,158.158],[119.491,178.627],[122.332,186.685]]],[[[110.788,233.74],[107.408,232.794],[105.541,230.534]],[[108.082,143.614],[118.109,160.766],[122.29,167.701]]],[[[111.276,233.471],[106.536,236.931],[104.719,236.076]],[[108.764,134.777],[114.896,149.147],[117.598,155.217]]],[[[111.324,222.983],[105.85,233.4],[103.744,236.192]],[[113.829,137.901],[119.186,151.679],[121.409,157.371]]]],"runSE":[[[[103.669,212.497],[114.922,221.628],[119.324,224.822]],[[96.716,151.22],[101.56,167.075],[103.992,173.487]]],[[[87.121,203.643],[98.248,213.82],[102.612,216.893]],[[110.634,170.587],[123.754,187.622],[129.053,194.277]]],[[[72.355,186.897],[81.635,204.629],[85.812,206.755]],[[128.85,192.757],[146.391,202.52],[153.343,206.111]]],[[[63.672,169.312],[67.225,190.794],[70.378,198.191]],[[143.932,211.896],[160.541,212.217],[166.896,211.56]]],[[[61.672,153.445],[58.681,174.453],[58.844,182.995]],[[150.58,224.149],[163.969,219.267],[168.932,216.153]]],[[[69.91,149.067],[61.549,167.759],[59.827,176.064]],[[139.685,226.358],[156.369,226.698],[162.51,224.725]]],[[[80.066,154.596],[72.765,172.751],[71.761,181.049]],[[122.799,219.31],[140.36,225.548],[147.282,227.683]]],[[[87.984,171.847],[89.644,193.062],[91.822,201.323]],[[105.973,211.382],[123.775,217.447],[130.782,219.328]]],[[[101.582,194.115],[113.46,211.788],[118.747,217.703]],[[89.047,202.698],[106.891,208.834],[113.901,210.514]]],[[[123.512,214.226],[137.774,223.456],[143.213,225.58]],[[74.352,185.187],[89.957,200.103],[97.288,202.322]]],[[[140.383,224.308],[153.08,224.897],[157.13,223.512]],[[65.679,167.642],[77.166,184.29],[82.048,190.748]]],[[[144.876,227.182],[155.354,224.766],[158.149,222.314]],[[63.172,154.538],[71.062,167.979],[74.804,173.273]]],[[[137.689,228.301],[148.445,230.515],[151.944,229.312]],[[71.019,143.935],[71.259,156.985],[72.027,162.336]]],[[[120.472,221.369],[131.553,230.624],[135.824,232.968]],[[83.582,143.407],[82.558,156.288],[82.486,161.535]]]],"runE":[[[[101.042,216.492],[122.235,218.903],[130.512,219.471]],[[83.15,160.361],[83.656,175.108],[84.522,180.836]]],[[[77.474,215.946],[98.617,219.44],[106.875,219.898]],[[98.405,173.686],[112.173,185.152],[117.783,189.548]]],[[[55.918,206.723],[74.107,218.766],[82.187,218.353]],[[123.615,186.862],[144.43,188.681],[152.716,189.116]]],[[[45.936,193.003],[54.981,211.876],[61.595,217.25]],[[148.776,197.666],[169.133,190.331],[176.868,186.756]]],[[[43.061,178.146],[45.201,199.33],[48.353,207.186]],[[162.744,205.65],[180.463,194.324],[186.679,188.895]]],[[[55.476,169.49],[51.517,190.734],[52.607,199.17]],[[148.003,213.168],[168.365,205.836],[175.441,201.125]]],[[[73.739,169.133],[69.053,189.772],[70.194,198.042]],[[124.129,214.562],[145.497,212.737],[153.921,211.693]]],[[[89.656,181.449],[95.311,201.148],[99.752,208.039]],[[100.452,215.022],[121.748,212.989],[130.131,211.683]]],[[[109.929,196.701],[127.556,208.264],[135.327,211.475]],[[76.837,214.734],[98.12,212.767],[106.48,211.264]]],[[[136.73,206.72],[158.485,208.491],[166.902,207.746]],[[56.489,204.481],[73.784,212.583],[82.071,211.567]]],[[[155.743,209.371],[175.807,203.174],[182.71,199.521]],[[45.961,190.913],[55.246,203.258],[59.31,207.864]]],[[[159.706,210.493],[177.904,202.138],[183.724,197.901]],[[46.864,178.14],[47.997,189.713],[49.106,194.003]]],[[[149.054,215.306],[169.005,211.161],[175.77,207.832]],[[57.28,163.755],[51.489,177.955],[49.871,183.482]]],[[[124.657,216.993],[145.802,219.574],[153.949,219.346]],[[69.982,157.995],[63.176,172.498],[60.851,178.241]]]],"runNE":[[[[104.834,220.245],[123.553,214.391],[130.856,211.732]],[[86.484,171.62],[82.356,187.117],[81.148,192.917]]],[[[88.051,228.056],[106.826,223.283],[114.14,220.517]],[[94.14,180.2],[100.49,187.5],[103.126,190.188]]],[[[72.333,226.553],[88.776,231.424],[96.026,227.836]],[[111.575,184.544],[123.472,179.588],[128.238,177.321]]],[[[66.9,216.026],[76.138,231.112],[82.339,233.832]],[[132.076,185.891],[144.258,171.818],[148.842,165.691]]],[[[64.834,202.193],[70.851,221.687],[75.146,228]],[[145.182,188.268],[156.852,170.856],[160.681,163.346]]],[[[74.153,189.035],[76.914,210.527],[80.18,218.061]],[[135.231,200.9],[147.342,186.843],[151.208,179.866]]],[[[89.825,181.65],[90.499,203.119],[93.116,210.611]],[[118.355,210.733],[131.012,201.862],[136.003,198.04]]],[[[104.416,187.647],[110.754,204.863],[114.856,209.984]],[[101.695,219.548],[114.011,210.554],[118.859,206.507]]],[[[119.49,195.579],[132.539,200.789],[138.243,201.208]],[[85.224,227.562],[97.48,218.649],[102.292,214.418]]],[[[135.461,196.74],[151.966,190.586],[158.43,186.759]],[[71.144,224.439],[79.998,227.125],[84.385,223.485]]],[[[145.479,193.377],[161.157,179.778],[166.869,173.513]],[[64.928,214.339],[66.572,224.421],[67.437,228.006]]],[[[146.591,193.449],[161.848,178.165],[167.283,171.597]],[[68.713,200.596],[62.424,213.236],[60.251,217.746]]],[[[138.713,202.099],[156.173,190.206],[162.241,184.22]],[[75.595,182.628],[67.164,199.773],[64.11,206.268]]],[[[121.428,212.419],[140.25,206.723],[147.501,203.306]],[[80.995,173.118],[72.395,190.812],[69.179,197.703]]]],"runN":[[[[112.824,221.559],[118.103,210.734],[120.155,206.138]],[[104.765,178.403],[98.421,196.069],[95.847,202.652]]],[[[112.658,232.88],[118.065,223.099],[120.151,218.385]],[[100.337,186.314],[95.55,193.291],[93.667,195.823]]],[[[111.985,234.772],[117.05,235.188],[119.222,229.649]],[[99.785,187.162],[95.794,180.569],[94.248,177.634]]],[[[114.283,224.894],[118.303,237.234],[120.458,238.224]],[[103.617,183.47],[100.487,167.522],[99.234,160.705]]],[[[114.236,211.498],[120.606,228.427],[123.528,233.246]],[[108.183,182.186],[106.967,162.609],[106.165,154.473]]],[[[115.001,196.252],[122.865,215.543],[126.392,221.671]],[[108.851,196.741],[105.617,180.845],[104.008,173.401]]],[[[118.901,184.813],[124.539,204.975],[127.1,211.395]],[[108.857,210.068],[105.39,199.294],[104.024,194.721]]],[[[123.619,186.812],[126.927,202.029],[128.288,206.019]],[[108.976,222.308],[105.095,211.567],[103.569,206.832]]],[[[124.663,191.405],[125.491,193.741],[125.785,192.918]],[[109.297,233.667],[105.345,223.034],[103.792,218.128]]],[[[120.449,190.131],[122.036,180.23],[122.76,174.914]],[[109.732,233.37],[104.958,235.212],[102.876,231.094]]],[[[115.604,185.697],[117.711,168.415],[118.887,160.723]],[[111.469,224.197],[104.509,235.381],[101.668,239.375]]],[[[113.212,186.034],[116.592,166.89],[118.459,158.81]],[[115.918,208.749],[105.891,224.769],[101.71,230.595]]],[[[112.724,196.417],[117.464,179.926],[119.281,172.307]],[[115.236,189.497],[109.104,209.659],[106.402,217.345]]],[[[112.676,210.326],[118.15,199.598],[120.256,194.243]],[[110.171,179.919],[104.814,200.503],[102.591,208.52]]]]},"elevation":{"walk":[[0.00064,0.01257],[0.00309,0.03464],[0.00236,0.0705],[0,0.00679],[0.00129,0],[0.04526,0.00007],[0.0396,0],[0.09766,0.00012],[0.04356,0.00057],[0.00586,0],[0.00062,0.0089],[0.00022,0.03659]],"run":[[0.00175,0.29631],[0,0.19003],[0,0.19786],[0.03492,0.15596],[0.16068,0.09415],[0.26311,0.01625],[0.27919,0.00118],[0.17723,0],[0.12642,0.0016],[0.13844,0.00122],[0.09403,0.03482],[0.0689,0.18533],[0.01407,0.32484],[0,0.361]]},"bearing":{"rows":[{"act":"walk","frames":12,"ms":86.11111111111111},{"act":"run","frames":14,"ms":50}]},"folio/arms/data.json":{"items":{"w0":{"key":"w0","side":"R","kind":"cut","title":"Tidegate Short Sword"},"w1":{"key":"w1","side":"R","kind":"cut","title":"Bellwarden Longsword"},"arming":{"key":"arming","side":"R","kind":"cut","title":"Watchman’s Arming Sword"},"w2":{"key":"w2","side":"R","kind":"heavy","title":"Breakwater Greatsword"},"rapier":{"key":"rapier","side":"R","kind":"thrust","title":"Lantern Court Rapier"},"w15":{"key":"w15","side":"R","kind":"cut","title":"Keelhook Cutlass"},"falchion":{"key":"falchion","side":"R","kind":"cut","title":"Orchard Falchion"},"w14":{"key":"w14","side":"R","kind":"thrust","title":"Saltglass Dagger"},"w3":{"key":"w3","side":"R","kind":"cut","title":"Cooper’s Broad Axe"},"w4":{"key":"w4","side":"R","kind":"heavy","title":"Northpass Battle Axe"},"w5":{"key":"w5","side":"R","kind":"cut","title":"Belfry Flanged Mace"},"w6":{"key":"w6","side":"R","kind":"heavy","title":"Lockkeeper’s War Hammer"},"w7":{"key":"w7","side":"R","kind":"pole","title":"Ferryman’s Spear"},"halberd":{"key":"halberd","side":"R","kind":"pole","title":"Beacon Halberd"},"w8":{"key":"w8","side":"R","kind":"pole","title":"Wayfarer’s Quarterstaff"},"w9":{"key":"w9","side":"R","kind":"channel","title":"Rootwake Oak Staff"},"w10":{"key":"w10","side":"R","kind":"channel","title":"Prism Sounding Staff"},"w11":{"key":"w11","side":"R","kind":"channel","title":"Whitecap Bone Staff"},"w12":{"key":"w12","side":"R","kind":"channel","title":"Furnace Iron Staff"},"w13":{"key":"w13","side":"R","kind":"cast","title":"Starling Wand"},"w25":{"key":"w25","side":"R","kind":"bow","title":"Reedbank Short Bow"},"w26":{"key":"w26","side":"R","kind":"bow","title":"Northwind Longbow"},"w27":{"key":"w27","side":"R","kind":"crossbow","title":"Gatelock Crossbow"},"w16":{"key":"w16","side":"R","kind":"throw","title":"Redfin Throwing Knives"},"farm-hoe":{"key":"farm-hoe","side":"R","kind":"hoe","title":"Hoe"},"taming-crook":{"key":"taming-crook","side":"R","kind":"offer","title":"Shepherd’s crook"},"shield-wooden":{"key":"shield-wooden","side":"L","kind":"block","title":"Tidewood Round Shield"},"shield-iron":{"key":"shield-iron","side":"L","kind":"block","title":"Fluted Iron Shield"},"shield-kite":{"key":"shield-kite","side":"L","kind":"block","title":"Beacon Kite Shield"},"shield-tower":{"key":"shield-tower","side":"L","kind":"block","title":"Red Tower Shield"},"off-book":{"key":"off-book","side":"L","kind":"read","title":"Spellbook"},"off-orb":{"key":"off-orb","side":"L","kind":"orb","title":"Glass Orb"},"rod":{"key":"rod","side":"R","kind":"fish","title":"Split-cane fishing rod"}}}};
// Decode the exact assets needed by a panel. Pin all its images for one
// synchronous pass, even if another panel fills the shared LRU while loading.
const decoded=new Map(), tasks=new Map(), cap=20*1024*1024;
let resident=0, set=null;
const stats=()=>({resident,cap,ready:decoded.size,pending:tasks.size,images:Object.keys(entries).length});
async function readImage(k){
 const path=entries[k];
 if(!path)throw new Error('Missing gait mapping '+k);
 if(decoded.has(path)){
  const im=decoded.get(path);
  decoded.delete(path);decoded.set(path,im);return im
 }
 if(tasks.has(path))return tasks.get(path);
 const request=(async()=>{
  const source=await bitmap(path);
  const im=clothStorage&&k.startsWith('folio/cloth/')?await clothStorage.pack(k.slice(12),source):source;
  if(im!==source)source.close?.();
  const bytes=4*im.width*im.height;
  while(decoded.size && resident+bytes>cap){
   const [old,frame]=decoded.entries().next().value;
   decoded.delete(old);resident-=4*frame.width*frame.height
  }
  decoded.set(path,im);resident+=bytes;
  return im
 })();
 tasks.set(path,request);
 try{return await request}finally{tasks.delete(path)}
}
const CharacterBank={
 data:id=>records[id],
 image:k=>{const im=set?.get(k);if(!im)throw Error('Unresolved gait file '+k);return im}
};
function clock(activity){
 const row=records.bearing.rows.find(r=>r.act===activity);
 if(!row)throw Error('Expected walk or run');
 return {duration:row.frames*row.ms,times:Array.from({length:row.frames},(_,i)=>i*row.ms)}
}
const cutNames={Loose:'loose',Bald:'bald',Short:'short',Tied:'gathered',Shaggy:'shaggy',Braid:'braid'};

const clothDyes={Indigo:'#37558f',Moss:'#546839',Wine:'#95303a',Ochre:'#9f6424',Plum:'#754482',Slate:'#54676f',Ivory:'#c3ab7e'};
const directions=['N','NE','E','SE','S','SW','W','NW'];
function resolve(look){
 const {sex,suit,face,hair,color,dye,hat,finish}=look;
 const palette=CutPlate.ramps[finish]||[];
 const tone=palette.length?{shadow:'#'+palette[0],mid:'#'+palette[1],light:'#'+palette[2]}:null;
 const colors=CharacterIdentity.hairColors[colorIndex[color]??1];
 const cap=hat==='none'&&['hood','death'].includes(suit)?'head-3':hat;
 const armor=['plate','knight','sunburst','gothic','milanese'].includes(suit);
 const c=look.cloth,material=c?.length===21?{shadow:c.slice(0,7),mid:c.slice(7,14),light:c.slice(14)}:null;
 const identity={sex,suit,hat:cap,shade:face.toLowerCase(),cut:cutNames[hair],colors,tone:color,dye:material?null:c||clothDyes[dye]||null,
  clothTone:armor||look.cloth?'Original':dye,armorPalette:armor?tone:material,headPalette:tone,right:null,left:null};
 identity.key=JSON.stringify(identity);
 return identity
}
async function prepare(look,activity,d,armed=false){
 const dir=directions[d],n=clock(activity).times.length;
 const id=resolve(look),need=new Set(CharacterIdentity.paths(id));
 const cloth=records.cloth.find(r=>r.key===look.suit&&r.body===(look.sex==='w'?'Woman':'Man')&&r.frames===n);
 if(!cloth)throw Error('Missing travel gait '+id.key);
 need.add('folio/cloth/'+cloth.file);
 const assets=new Map(await Promise.all([...need].map(async k=>[k,await readImage(k)])));
 return {look,id,cloth,assets,d,dir,activity,n,inks:armed?null:mittInk(look)}
}
// The garment is copied into a cropped card before the next key.
const clothSurface=document.createElement('canvas');
clothSurface.width=224;clothSurface.height=272;
function clothCell(panel,key,contact){
 const {id,dir,activity,cloth:r}=panel;
 const w=r.width,h=r.height;
 const im=CharacterBank.image('folio/cloth/'+r.file);
 const canvas=clothSurface;
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 g.resetTransform();g.clearRect(0,0,w,h);
 if(dir.includes('W')){g.translate(w,0);g.scale(-1,1)}
 const source='S SE E NE N'.split(' ').indexOf(dir.replace('W','E'));
 const u=key%r.cols,v=source*Math.ceil(r.frames/r.cols)+Math.floor(key/r.cols);
 if(!clothStorage?.draw(g,im,u,v,0,0))g.drawImage(im,u*w,v*h,w,h,0,0,w,h);
 g.resetTransform();
 if(id.suit==='knight'&&!id.armorPalette){
  const pix=g.getImageData(0,0,w,h);
  CharacterArmed.finish(pix,w,h,r,source);g.putImageData(pix,0,0)
 }
 const hands=palms(id,activity,dir,key);
 const soles=id.suit==='death'?contact.flat().map(([x,y])=>[dir.includes('W')?w-x:x,y]):null;
 const seat={bodyHeight:182,activity,phase:key,cut:id.suit,hands,soles,inks:panel.inks,outfit:panel.look};
 if(!CharacterIdentity.apply(canvas,id,dir,seat))throw Error('Failed gait identity '+id.key);
 return {canvas,ox:w/2,oy:219,source:r.file,hands}
}
function cell(panel,i){
 const {n,dir,activity}=panel;
 const mirrored=dir.includes('W'),phase=(i+(mirrored?n/2:0))%n;
 const track=records.contact[activity+dir.replace('W','E')][phase],heights=records.elevation[activity][phase];
 const feet=track.map((foot,k)=>{
  const [u,v]=foot.reduce((a,b)=>a[1]>b[1]?a:b);
  return [(u-112)*(mirrored?-1:1),v-219,heights[k]]
 });
 const previous=set;set=panel.assets;
 try{
  const body=clothCell(panel,phase,track);
  return {...body,feet,phase,flight:activity==='run'&&Math.min(...heights)>=.06};
 }finally{set=previous}
}

const sat=x=>Math.max(0,Math.min(1,x));
function gradient(stops,colors){
 return Array.from({length:256},(_,v)=>{
  if(v>=stops.at(-1))return colors.at(-1);
  const j=Math.max(1,stops.findIndex(l=>l>=v));
  const k=(v-stops[j-1])/(stops[j]-stops[j-1]);
  return colors[j-1].map((a,c)=>a+k*(colors[j][c]-a))
 })
}
const cloth=(a,b,c)=>gradient([0,34,105,201,255],[[9,6,8],a,b,c,[255,251,223]]);
const dyes={
 Original:null,Indigo:cloth([19,26,47],[55,85,143],[162,194,227]),
 Moss:cloth([21,30,18],[84,104,57],[178,198,131]),Wine:cloth([47,13,20],[149,48,58],[222,133,129]),
 Ochre:cloth([43,26,11],[159,100,36],[245,194,97]),Plum:cloth([38,21,41],[117,68,130],[214,164,214]),
 Slate:cloth([20,27,32],[84,103,111],[181,198,193]),Ivory:cloth([56,44,35],[195,171,126],[255,243,205])
};
// Match Wardrobe's protected brass trim and Knight value curve. Apply
// one finish to the actual traveling plate before its identity pass.
function travelMetal(frame,m,look){
 if(!look.armorPalette||!['plate','knight','sunburst','gothic','milanese'].includes(look.suit))return false;
 const id=look.suit,knight=id==='knight';
 const colors=['shadow','mid','light'].map(k=>look.armorPalette[k].slice(1).match(/../g).map(c=>parseInt(c,16)));
 const {width:w,height:h,data:p}=frame;
 const y0=Math.max(0,Math.floor(m.y+m.h*.44));
 for(let i=y0*w*4;i<p.length;i+=4){
  if(!p[i+3])continue;
  const y=Math.floor(i/(4*w)),x=i/4%w;
  if(y<m.y+m.h*1.05&&Math.abs(x-m.x)<m.h*.38)continue;
  const r=p[i],b=p[i+2],l=.27*r+.59*p[i+1]+.14*b;
  let area=sat((49-r+b)/17),edge=knight?sat((r-b-13)/14)*sat((l-42)/49):0;
  if(id==='sunburst')area*=sat((30-r+b)/18);
  if(id==='gothic'&&b>r+9&&p[i+1]>r+6)area=0;
  let lum=l*(knight?1-.27*(1-sat((l-165)/86)):1),v=sat((lum-18)/190)*2,k=v<1?0:1;
  for(let q=0;q<3;q++){
   const base=colors[k][q]+(colors[k+1][q]-colors[k][q])*(v-k);
   const shade=base*(.45+.55*sat(lum/27))+(255-base)*sat((lum-210)/46);
   const value=shade*.93+p[i+q]*.07;
   p[i+q]+=area*(value+([1.32,1.04,.66][q]*l-value)*edge-p[i+q])
  }
 }
 return true
}
// Wardrobe uses different masks for woven cloth, red leathers, blue
// chain and the scarlet robe. Match the guard on whole W26 travel cells.
// The belt, brass trim, trousers and exposed hands keep their original hue.
function travelFabric(frame,m,look){
 if(travelMetal(frame,m,look))return true;
 const type=look.suit,tint=dyes[look.clothTone];
 if(!tint)return false;
 const {width:w,height:h,data:p}=frame;
 const long=type==='robe'||type==='hood'||type==='death';
 const tall=long?1.24:.59;
 const start=Math.max(0,Math.floor(m.y+m.h*.49)),end=Math.min(h,Math.ceil(m.y+m.bodyHeight*tall));
 const leather=type==='leather'||type==='studded';
 for(let y=start;y<end;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x);
  if(p[i+3]<16)continue;
  const q=(y-m.y)/m.bodyHeight,u=Math.abs(x-m.x)/m.bodyHeight;
  if(q<.184&&u<.05)continue;
  const r=p[i],v=p[i+1],b=p[i+2],l=.2126*r+.7152*v+.0722*b;
  if((type!=='death'||v>38)&&m.hands?.some(point=>point&&(x-point[0])**2+(y-point[1])**2<42))continue;
  const hand=r-v>19&&v-b>7&&v-b<(r-v)*1.44;
  const skin=hand&&(type==='tunic'||long||type==='courier'||type==='embroidered');
  if(skin&&(q>.265||u<.057)&&type!=='death')continue;
  if(!long&&q>.4&&(u>.17||y>149))continue;
  let k=0,light=1;
  if(type==='chain'){k=sat((b-r+3)/15)*sat((105-l)/25);light=1.48}
  else if(leather){
   k=sat((r-v-13)/21)*sat((32-(v-b))/10);light=1.29;
   if(type==='studded'){k=sat((r-b-7)/15)*sat((34-(v-b))/18);light=1.53}
   k*=sat((.54-q)*32)
  }else if(type==='work'){const hold=q>.31&&u>.084||q>.48?sat((r-v-19)/15)*sat((r-2*v+b+1)/13):sat((r-v-31)/12)*sat((r-2*v+b-10)/10);
   k=sat((66-r+v)/20)*sat((97-r+b)/28)*sat((l-66)/32)*(1-hold);light=.67}
  else if(type==='embroidered'){k=sat((b-r+8)/16);light=1.43}
  else if(type==='death'){
   // Warm glints on the raised boot have the same red component as the
   // robe. Keep the W10 sole landmarks on their native leather ramp.
   if(y>181&&v>32&&r-v<42&&m.soles.some(([a,b])=>(x-a)**2+(y-b+3)**2<122))continue;
   k=sat((r-v-10-Math.max(0,v-b)*2.15)/15)*sat((96-v)/38);light=1.65
  }
  else if(type==='courier'){k=sat((v-r+18)/13)*sat((34-r+b)/20);light=1.18}
  else if(type==='tunic'){k=sat((v-r+17)/11)*sat((b-r+29)/13);light=1.16}
  else{k=sat((v-r+7)/11)*sat((b-r+16)/15);light=1.46}
  if(k>0){
   const c=tint[Math.min(255,Math.round(l*light))];
   for(let j=0;j<3;j++)p[i+j]+=(c[j]-p[i+j])*k*.93
  }
 }
 return true
}
// W26 painted knuckles. Tunic and fitted metal, plate and knight, robe, hood and death.
// Five bearings per action. Right dx, y then left dx, y. A zero y denotes occlusion.
const palmTracks={"tunic":{"m":{"walk":[
[29,122,-29,132,25,110,-29,143,0,0,-29,150,0,0,-35,157,22,117,-37,159,24,127,-39,143,29,141,-34,120,28,148,0,0,28,152,0,0,30,155,0,0,33,148,0,0,35,137,-25,123],
[32,137,-22,114,39,123,-31,122,44,118,-37,132,46,119,-38,135,40,131,-39,136,31,142,-27,123,20,142,0,0,8,150,0,0,1,151,20,96,0,153,25,98,9,154,0,0,26,148,0,0],
[15,151,0,0,29,134,0,0,41,135,-27,116,44,137,-25,117,34,145,-17,122,18,149,0,0,-4,145,23,113,-14,141,35,108,-26,146,39,112,-26,150,50,116,-14,152,45,115,4,157,30,121],
[-11,148,24,117,-2,147,0,0,12,147,0,0,13,149,0,0,6,151,0,0,-11,151,33,128,-26,141,41,128,-27,139,45,130,-35,137,43,128,-35,140,45,134,-31,149,46,137,-23,151,39,132],
[-31,141,28,137,-27,149,29,129,-23,150,29,125,-15,154,34,132,-13,159,35,137,-19,150,38,137,-25,136,21,144,-25,125,19,138,-28,124,12,139,-31,130,12,147,-35,139,20,153,-36,144,22,140]],"run":[
[0,0,0,0,0,0,-35,125,0,0,-34,131,0,0,-35,132,0,0,-34,133,0,0,-34,127,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[46,102,0,0,46,89,-27,114,41,73,-39,112,38,69,-44,112,36,72,-47,116,36,85,-39,115,41,106,0,0,43,119,0,0,31,126,33,96,23,125,40,86,19,120,35,84,18,116,31,86,24,117,27,89,38,115,0,0],
[40,119,0,0,48,110,-9,100,52,96,-16,102,50,87,-26,98,45,91,-29,99,40,105,0,0,40,119,0,0,33,133,40,116,9,133,48,109,-4,125,44,102,-8,122,40,96,-10,120,36,101,-1,124,36,103,22,128,31,111],
[18,140,32,125,29,127,0,0,34,116,0,0,33,110,0,0,31,110,0,0,28,120,0,0,18,138,34,123,2,145,46,135,-9,136,45,133,-17,125,38,115,-22,118,32,106,-32,115,25,103,-27,118,26,106,-10,133,30,128],
[-9,143,28,143,-3,141,30,138,-3,128,34,125,-2,121,33,111,-2,124,35,111,-6,132,34,121,-17,148,31,143,-28,139,21,153,-30,139,11,149,-26,124,5,133,-27,117,5,127,-27,114,6,121,-28,122,3,128,-25,135,13,143]]},"w":{"walk":[
[25,127,-24,136,23,115,-26,147,0,0,-27,155,0,0,-28,162,18,122,-33,162,23,138,-35,148,25,145,-27,124,25,150,0,0,22,155,0,0,24,160,0,0,29,157,0,0,32,149,-20,128],
[28,143,-11,123,32,129,-20,131,34,124,-28,139,30,126,-33,140,29,133,-34,145,22,147,-21,129,21,147,0,0,8,147,0,0,7,151,21,106,7,154,23,108,15,156,0,0,23,153,0,0],
[17,151,0,0,24,143,0,0,33,143,-18,126,38,137,-21,132,31,147,0,0,17,153,0,0,2,154,19,120,-13,146,30,118,-20,148,36,121,-21,152,37,125,-13,156,35,126,7,158,21,131],
[-11,154,17,136,-1,152,0,0,8,150,0,0,10,154,0,0,4,156,0,0,-11,153,27,134,-22,145,37,134,-23,142,42,134,-29,141,38,135,-30,144,40,138,-26,151,40,142,-23,152,33,137],
[-25,151,24,144,-22,152,26,135,-20,154,26,135,-14,157,33,141,-16,158,33,145,-19,145,35,147,-20,143,29,152,-19,128,20,145,-19,128,13,145,-22,134,11,152,-26,139,15,154,-29,146,22,151]],"run":[
[0,0,0,0,0,0,-29,135,0,0,-29,135,0,0,-29,136,0,0,-29,136,0,0,-27,135,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[37,118,0,0,41,104,-15,122,40,93,-25,119,37,88,-29,122,35,89,-29,121,36,98,-21,119,39,114,0,0,39,130,0,0,34,134,30,106,24,129,33,97,21,126,29,93,21,125,28,94,24,130,24,101,32,129,0,0],
[38,133,0,0,48,123,0,0,49,110,-4,113,49,102,-10,111,44,105,-12,108,42,118,0,0,38,133,0,0,32,144,37,125,22,144,46,122,11,136,45,114,4,129,40,107,2,126,37,108,5,131,36,115,22,138,31,122],
[12,145,26,130,25,132,0,0,24,122,0,0,27,114,0,0,26,115,0,0,24,124,0,0,15,145,30,128,-3,150,38,138,-10,144,36,137,-16,133,31,123,-23,127,27,115,-25,123,25,112,-21,126,25,116,-10,141,27,138],
[-10,145,24,147,-8,141,30,138,-5,132,29,124,-4,126,31,115,-8,126,28,116,-6,135,26,128,-10,145,23,144,-23,150,20,155,-23,140,8,147,-21,131,4,135,-21,119,-3,129,-24,115,1,128,-25,126,5,130,-25,138,8,143]]}},"plate":{"m":{"walk":[
[27,128,-29,133,25,112,-30,143,0,0,-32,152,0,0,-36,155,21,119,-37,158,26,130,-39,143,28,141,-35,126,29,148,0,0,31,154,0,0,35,154,0,0,36,152,0,0,36,138,-25,126],
[32,143,-26,118,41,124,-33,124,44,118,-39,138,45,122,-41,140,40,131,-43,139,35,146,-29,129,20,143,0,0,8,150,0,0,3,155,24,97,1,157,27,99,11,156,0,0,29,148,0,0],
[15,151,0,0,36,134,0,0,45,136,-28,119,47,136,-25,120,34,146,-19,122,18,149,0,0,-7,146,25,116,-18,141,36,108,-28,147,41,114,-28,152,51,119,-17,153,46,118,1,158,32,124],
[-11,151,24,121,-1,148,0,0,13,150,0,0,15,152,0,0,7,154,0,0,-11,154,36,132,-26,144,43,130,-28,141,45,132,-34,139,44,131,-34,143,47,138,-31,150,47,140,-22,152,41,134],
[-30,144,29,137,-27,151,29,132,-23,151,31,128,-15,156,35,133,-13,160,36,136,-19,152,38,139,-24,137,22,145,-26,129,21,138,-27,129,12,139,-32,133,17,145,-34,143,22,155,-34,148,24,143]],"run":[
[0,0,0,0,0,0,-36,130,0,0,-36,134,0,0,-38,137,0,0,-38,136,0,0,-37,130,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[47,100,0,0,46,89,-27,120,41,74,-38,115,37,71,-48,115,36,74,-53,120,38,85,-42,120,38,105,0,0,43,121,0,0,32,128,36,100,23,122,40,85,21,123,37,85,17,117,30,87,24,116,28,89,41,116,0,0],
[40,120,0,0,47,113,-9,104,49,96,-13,100,49,89,-20,100,45,94,-27,104,38,103,0,0,38,121,0,0,30,134,38,121,11,135,49,110,-4,125,47,104,-8,122,38,98,-10,120,40,102,-2,125,36,103,20,131,29,115],
[21,143,33,127,31,125,0,0,35,116,0,0,33,111,0,0,31,111,0,0,29,121,0,0,19,139,36,125,2,145,47,139,-9,136,46,136,-17,123,41,116,-22,119,34,109,-34,118,25,107,-29,120,27,110,-10,133,30,131],
[-9,143,28,144,-3,141,32,141,-3,128,32,128,-2,121,35,116,-2,124,36,113,-6,132,34,126,-18,148,32,145,-27,142,25,153,-31,142,11,149,-27,128,5,133,-26,120,5,127,-27,118,6,121,-29,124,3,128,-25,138,15,144]]},"w":{"walk":[
[26,130,-25,140,23,118,-26,148,0,0,-27,155,0,0,-30,162,18,128,-34,166,26,143,-34,156,26,147,-29,129,27,149,0,0,27,156,0,0,29,164,0,0,34,157,0,0,34,150,-23,132],
[29,145,-14,126,34,132,-22,134,36,127,-31,143,32,131,-35,145,30,139,-36,149,23,150,-24,131,20,146,0,0,8,150,0,0,7,154,23,109,8,161,24,114,15,157,0,0,24,152,0,0],
[18,155,0,0,27,148,0,0,36,146,-22,133,43,141,-24,137,33,151,0,0,18,152,0,0,-4,155,20,128,-13,151,32,124,-22,148,39,126,-22,153,41,132,-11,157,41,134,2,159,23,133],
[-13,156,17,136,-1,155,0,0,8,154,0,0,10,156,0,0,6,160,0,0,-13,155,30,139,-22,146,38,135,-22,145,44,135,-27,146,40,136,-29,149,42,141,-26,152,41,143,-22,154,32,138],
[-26,154,25,147,-22,154,28,137,-20,158,28,138,-16,159,36,145,-14,160,36,147,-18,148,37,150,-20,144,32,151,-20,131,22,146,-20,131,15,147,-23,136,12,154,-26,141,18,154,-30,148,25,151]],"run":[
[0,0,0,0,0,0,-33,142,0,0,-32,141,0,0,-31,140,0,0,-28,141,0,0,-29,139,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[38,117,0,0,42,101,-14,125,41,92,-24,124,37,86,-29,123,36,88,-29,124,35,96,-20,123,38,114,0,0,37,131,0,0,31,134,32,109,27,132,35,101,23,129,33,98,22,126,29,97,27,131,28,104,36,131,0,0],
[37,135,0,0,47,126,0,0,47,112,-5,116,50,106,-9,114,43,107,-11,113,40,119,0,0,35,133,0,0,32,147,38,129,20,145,45,126,12,136,46,114,4,129,41,111,2,126,36,113,5,131,38,119,24,142,32,128],
[14,150,28,136,28,134,0,0,26,122,0,0,30,113,0,0,28,111,0,0,28,125,0,0,18,145,32,128,-3,150,41,141,-10,144,38,140,-19,134,34,124,-25,126,29,118,-28,125,28,118,-24,128,27,121,-10,141,29,143],
[-12,146,26,150,-10,141,31,141,-5,132,29,127,-4,126,31,122,-7,127,29,121,-6,135,28,133,-11,146,26,148,-23,149,23,156,-22,141,11,147,-20,132,4,135,-27,121,-3,129,-24,118,1,128,-24,127,5,130,-26,141,11,145]]}},"robe":{"m":{"walk":[
[29,127,-29,137,25,115,-31,145,0,0,-31,149,0,0,-36,159,22,127,-40,159,24,135,-40,145,29,143,-34,125,28,155,0,0,32,156,0,0,34,160,0,0,36,153,0,0,37,139,-25,133],
[33,139,-26,117,40,125,-30,123,44,119,-39,134,46,119,-40,137,39,132,-42,137,31,143,-31,123,18,140,0,0,7,151,0,0,1,151,21,97,2,153,25,97,10,154,0,0,29,149,0,0],
[12,151,0,0,34,136,0,0,47,135,-29,122,47,138,-28,122,34,144,-24,118,15,150,0,0,-4,145,23,114,-19,146,37,114,-27,149,41,113,-29,154,51,119,-21,145,44,116,4,157,32,123],
[-12,147,23,117,-1,146,0,0,12,147,0,0,10,146,0,0,7,150,0,0,-12,146,34,129,-26,142,42,129,-27,139,45,130,-34,137,44,129,-34,141,45,135,-31,150,46,139,-22,152,39,134],
[-30,145,28,139,-27,151,30,133,-23,151,30,129,-15,156,35,135,-15,160,35,139,-19,151,39,139,-26,137,23,145,-27,129,21,138,-29,131,15,142,-33,134,14,148,-35,142,21,155,-35,147,24,143]],"run":[
[0,0,0,0,0,0,-36,130,0,0,-38,133,0,0,-40,133,0,0,-37,135,0,0,-36,130,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[47,103,0,0,46,91,0,0,41,73,0,0,39,72,0,0,36,76,0,0,36,86,0,0,39,106,0,0,43,120,0,0,29,125,33,98,24,125,40,87,20,119,35,85,20,117,31,86,23,114,25,89,39,114,0,0],
[41,122,0,0,47,111,0,0,52,96,0,0,50,88,0,0,46,92,0,0,40,105,0,0,38,121,0,0,31,134,38,118,9,133,46,110,-4,127,44,104,-11,122,40,97,-13,120,37,103,-1,126,38,107,24,131,34,116],
[19,140,31,127,30,125,0,0,33,115,0,0,33,110,0,0,31,111,0,0,26,120,0,0,19,140,34,124,2,148,47,136,-10,137,46,135,-19,126,40,118,-25,118,30,106,-32,115,18,107,-27,119,29,108,-11,132,32,130],
[-10,144,29,144,-3,140,31,139,-6,130,33,125,-3,122,34,113,-2,124,37,111,-6,131,35,124,-17,149,34,145,-29,140,22,154,-29,139,12,148,-26,125,5,133,-28,118,6,127,-28,116,5,122,-28,122,4,128,-27,137,15,144]]},"w":{"walk":[
[26,131,-25,140,24,119,-27,149,0,0,-29,155,0,0,-32,164,19,130,-36,164,25,143,-35,155,25,145,-28,128,27,153,0,0,27,161,0,0,29,164,0,0,31,162,0,0,33,150,-22,136],
[29,145,-16,123,32,132,-21,135,35,125,-31,142,29,130,-35,143,29,136,-36,146,23,150,-26,126,21,144,0,0,9,149,0,0,9,152,23,107,8,154,24,109,12,155,0,0,23,149,0,0],
[17,151,0,0,31,148,0,0,38,145,-21,132,40,139,-22,139,34,151,0,0,17,157,0,0,4,154,20,121,-16,153,32,122,-23,151,36,124,-24,156,37,130,-15,151,36,133,7,160,24,132],
[-12,155,20,133,0,151,0,0,10,151,0,0,7,155,0,0,4,157,0,0,-10,155,30,139,-25,148,38,135,-26,147,45,140,-31,147,41,140,-31,151,45,143,-27,155,44,148,-26,156,35,139],
[-25,153,24,148,-22,156,27,143,-21,155,27,138,-19,152,33,145,-18,162,34,148,-19,150,36,150,-21,147,31,153,-19,134,20,147,-21,134,13,145,-23,138,13,153,-27,143,17,155,-29,147,23,150]],"run":[
[0,0,0,0,0,0,-30,140,0,0,-29,137,0,0,-29,140,0,0,-29,138,0,0,-28,139,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[37,119,0,0,39,104,0,0,39,96,0,0,36,90,0,0,37,91,0,0,34,102,0,0,35,113,0,0,36,134,0,0,32,135,29,106,24,132,30,98,22,128,30,96,23,127,27,96,24,130,24,102,32,128,0,0],
[38,134,0,0,47,123,0,0,48,111,0,0,49,103,0,0,44,106,0,0,41,119,0,0,39,133,0,0,31,145,37,127,23,145,45,123,13,137,45,115,2,128,39,108,2,125,36,108,6,133,36,116,23,140,31,123],
[13,146,27,133,25,133,0,0,24,124,0,0,28,116,0,0,27,115,0,0,26,125,0,0,16,144,31,129,-3,150,38,138,-11,144,36,136,-19,133,32,126,-27,127,27,117,-28,124,27,115,-24,128,26,119,-9,145,30,145],
[-12,148,25,150,-8,141,31,139,-4,131,31,126,-4,129,32,119,-8,127,26,118,-6,135,27,130,-10,145,24,146,-22,149,22,155,-23,140,8,146,-21,131,4,136,-22,119,0,129,-26,117,4,130,-22,127,8,131,-26,140,11,144]]}},"hood":{"m":{"walk":[
[28,127,-29,133,24,112,-31,145,0,0,-31,152,0,0,-36,155,22,124,-39,157,24,129,-39,142,29,141,-33,124,30,148,0,0,30,152,0,0,32,155,0,0,33,152,0,0,36,137,-27,128],
[32,141,-24,122,41,122,-33,125,47,119,-39,139,47,121,-40,140,39,133,-40,139,31,144,-27,126,19,142,0,0,6,150,0,0,1,151,24,99,1,154,27,98,11,153,0,0,28,147,0,0],
[17,151,0,0,35,136,0,0,47,136,-29,123,49,137,-25,124,37,143,-18,126,18,150,0,0,-4,145,25,119,-17,146,41,112,-25,146,45,116,-24,156,52,123,-17,150,49,121,3,158,35,127],
[-18,149,24,125,-4,150,0,0,5,146,0,0,13,152,0,0,8,156,0,0,-16,151,34,130,-27,142,41,131,-27,140,44,135,-36,143,45,133,-36,146,45,135,-32,153,48,138,-25,153,41,138],
[-31,148,27,143,-26,155,29,137,-23,155,29,134,-13,159,34,136,-15,157,35,143,-18,152,36,145,-24,138,22,145,-25,129,20,139,-28,132,13,142,-31,137,13,153,-33,143,20,156,-34,145,22,143]],"run":[
[0,0,0,0,0,0,-37,130,0,0,-37,133,0,0,-38,135,0,0,-36,135,0,0,-37,129,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[42,105,0,0,46,91,0,0,40,77,0,0,39,73,0,0,35,77,0,0,33,88,0,0,37,108,0,0,40,124,0,0,25,125,31,99,23,123,40,88,20,122,35,86,21,120,31,91,23,117,28,92,38,117,0,0],
[39,122,0,0,47,112,0,0,49,99,0,0,50,90,0,0,44,91,0,0,39,106,0,0,36,121,0,0,30,135,37,119,9,132,45,112,-5,125,45,103,-8,122,39,99,-11,119,37,103,-3,123,35,107,21,130,27,113],
[17,141,32,130,33,128,0,0,34,117,0,0,35,111,0,0,31,110,0,0,28,121,0,0,19,139,35,125,2,145,44,135,-13,135,42,132,-20,126,36,115,-24,117,34,110,-32,115,16,107,-29,117,27,109,-11,132,30,129],
[-9,144,29,146,-4,142,32,141,-3,129,35,129,0,124,39,116,-2,124,41,115,-7,133,34,128,-18,148,35,147,-26,144,26,156,-29,144,15,150,-31,129,6,134,-29,120,5,127,-27,119,8,124,-27,125,3,128,-27,137,16,143]]},"w":{"walk":[
[25,131,-24,139,22,119,-27,149,0,0,-28,158,0,0,-31,159,18,128,-34,160,24,141,-34,150,23,144,-27,128,24,150,0,0,24,153,0,0,27,159,0,0,31,158,0,0,32,151,-20,130],
[31,145,-13,131,35,133,-22,136,34,128,-29,147,32,131,-35,146,32,139,-36,147,20,150,-24,137,19,140,0,0,7,147,0,0,8,151,24,106,10,154,25,107,13,153,0,0,23,149,0,0],
[12,157,0,0,31,148,0,0,35,145,-19,134,40,143,-24,141,35,152,0,0,17,152,0,0,3,153,21,122,-14,155,33,124,-22,147,40,125,-22,151,43,130,-15,154,38,131,7,159,23,134],
[-16,159,19,129,1,155,0,0,5,152,0,0,10,154,0,0,4,158,0,0,-13,156,32,139,-24,146,40,136,-21,147,44,137,-26,151,45,142,-29,154,40,138,-27,156,45,151,-24,153,37,139],
[-24,153,24,146,-20,155,28,138,-21,155,27,138,-13,159,35,145,-15,161,36,150,-18,148,36,152,-19,141,31,152,-18,129,23,145,-19,131,16,146,-22,138,13,155,-24,141,18,155,-27,148,23,153]],"run":[
[0,0,0,0,0,0,-30,138,0,0,-31,139,0,0,-30,139,0,0,-29,136,0,0,-28,138,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[38,120,0,0,40,107,0,0,41,98,0,0,38,92,0,0,37,94,0,0,34,107,0,0,36,116,0,0,38,133,0,0,31,136,31,110,27,131,33,102,24,128,31,100,23,128,31,101,24,131,26,106,34,130,0,0],
[38,135,0,0,47,127,0,0,52,114,0,0,52,106,0,0,42,104,0,0,38,119,0,0,37,135,0,0,27,146,35,129,25,142,45,125,12,136,46,118,3,130,42,113,3,125,38,111,5,134,37,120,22,146,32,131],
[12,146,26,133,26,132,0,0,23,123,0,0,28,115,0,0,26,113,0,0,26,122,0,0,16,143,30,130,-2,153,36,140,-5,147,36,139,-16,135,31,123,-26,125,27,116,-28,123,27,115,-23,128,27,118,-10,145,29,145],
[-11,148,25,150,-8,142,30,139,-5,132,30,127,-3,131,33,120,-6,129,29,120,-7,136,28,132,-10,145,26,147,-22,152,21,159,-23,143,8,147,-21,133,5,135,-27,123,-4,132,-27,117,2,129,-26,129,5,131,-25,141,12,145]]}},"death":{"m":{"walk":[
[29,123,-27,134,26,113,-29,144,0,0,-30,151,0,0,-35,157,22,127,-38,158,24,134,-38,144,29,143,-34,125,29,150,0,0,31,155,0,0,34,158,0,0,34,150,0,0,36,139,-25,132],
[32,142,-24,115,40,126,-33,125,44,123,-39,138,45,122,-41,142,36,135,-44,142,31,146,-29,129,18,145,0,0,6,153,0,0,1,150,23,95,1,157,27,100,10,153,0,0,28,152,0,0],
[15,151,0,0,34,136,0,0,46,136,-28,121,49,137,-25,124,36,143,-21,127,19,150,0,0,-4,145,27,116,-17,147,38,112,-27,150,43,114,-24,154,52,121,-16,156,50,120,10,163,34,123],
[-14,153,22,118,-1,151,0,0,8,147,0,0,15,151,0,0,6,157,0,0,-13,152,34,133,-27,145,40,129,-29,142,45,134,-32,140,43,129,-37,148,47,140,-35,154,45,138,-26,158,37,136],
[-30,147,27,142,-29,153,27,135,-25,156,27,130,-17,159,33,137,-13,162,35,141,-19,156,36,142,-25,137,25,145,-24,130,22,141,-27,132,15,143,-32,136,15,152,-36,144,21,155,-35,148,25,144]],"run":[
[0,0,0,0,0,0,-36,131,0,0,-36,137,0,0,-35,137,0,0,-37,137,0,0,-35,130,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[43,104,0,0,46,92,0,0,41,75,0,0,39,71,0,0,35,74,0,0,33,86,0,0,42,106,0,0,39,122,0,0,31,128,32,98,22,124,40,85,17,120,33,84,18,117,31,87,23,118,27,90,41,116,0,0],
[40,122,0,0,47,112,0,0,49,97,0,0,49,88,0,0,45,92,0,0,37,105,0,0,35,121,0,0,29,134,38,119,10,132,48,110,-4,124,44,105,-8,125,39,98,-17,122,37,101,-6,125,37,103,22,128,33,119],
[16,143,31,132,30,129,0,0,33,117,0,0,31,112,0,0,30,112,0,0,26,122,0,0,16,138,31,128,-3,144,44,140,-14,136,41,136,-24,126,39,121,-29,118,28,109,-32,115,25,103,-31,124,28,112,-14,134,30,135],
[-6,146,29,149,-5,144,29,145,-4,130,32,131,4,128,33,111,1,128,40,119,-4,133,34,132,-18,149,30,149,-28,146,20,154,-29,143,11,148,-33,130,5,134,-33,125,4,130,-33,121,6,128,-35,130,0,133,-25,144,15,150]]},"w":{"walk":[
[25,133,-24,138,24,120,-25,151,0,0,-29,157,0,0,-30,162,17,130,-34,163,23,142,-35,154,24,144,-28,124,26,151,0,0,25,154,0,0,28,158,0,0,31,157,0,0,33,148,-21,130],
[28,149,-17,123,32,138,-25,140,34,129,-36,147,31,133,-35,146,28,140,-40,152,21,151,-28,128,23,146,0,0,8,147,0,0,8,151,24,108,8,153,25,112,14,156,0,0,26,152,0,0],
[17,157,0,0,20,156,0,0,40,146,-18,126,41,140,-22,142,32,152,0,0,22,153,0,0,0,158,22,121,-14,152,35,123,-20,153,37,124,-21,157,40,129,-13,156,39,129,7,162,25,135],
[-14,160,19,139,-3,156,0,0,7,156,0,0,8,157,0,0,3,160,0,0,-12,159,29,141,-22,145,37,137,-22,146,43,139,-28,147,39,142,-31,154,41,148,-29,154,41,147,-27,156,31,144],
[-25,154,26,151,-23,155,28,142,-21,157,28,141,-17,158,34,146,-16,161,34,149,-18,153,37,150,-21,146,29,152,-18,135,24,147,-21,138,15,145,-24,140,13,156,-28,144,19,154,-28,152,23,154]],"run":[
[0,0,0,0,0,0,-30,139,0,0,-31,140,0,0,-30,140,0,0,-31,138,0,0,-28,141,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
[37,120,0,0,39,108,0,0,39,98,0,0,40,95,0,0,38,95,0,0,32,103,0,0,36,117,0,0,40,131,0,0,35,137,31,111,28,131,33,100,29,128,33,98,24,128,28,98,28,132,28,104,34,132,0,0],
[35,135,0,0,49,122,0,0,49,109,0,0,48,103,0,0,42,100,0,0,40,117,0,0,34,131,0,0,28,144,35,127,21,141,44,123,13,138,41,117,5,128,38,111,2,127,37,111,6,135,36,116,25,144,32,128],
[10,148,27,136,24,133,0,0,26,124,0,0,32,116,0,0,28,115,0,0,26,125,0,0,16,143,33,132,0,160,37,148,-6,157,37,144,-19,139,31,123,-28,132,27,115,-25,123,29,123,-21,126,30,126,-12,146,27,138],
[-9,152,25,156,-5,146,26,145,-4,139,29,133,-4,135,29,126,-9,136,31,127,-6,142,26,128,-12,152,23,153,-21,154,22,158,-22,142,12,149,-21,135,4,140,-30,123,-4,132,-33,121,-4,133,-25,132,5,137,-25,144,11,147]]}}};

function palms(id,activity,dir,phase){
 const group=({plate:'plate',knight:'plate',robe:'robe',hood:'hood',death:'death'})[id.suit]||'tunic';
 const west=dir.includes('W'),d=directions.indexOf(dir.replace('W','E'));
 const row=palmTracks[group][id.sex][activity][d];
 const hand=j=>row[j+1]?[112+(west?-row[j]:row[j]),row[j+1]]:null;
 return [hand(4*phase+(west?2:0)),hand(4*phase+(west?0:2))]
}
// Re-light only the painted hands. Preserve the moving fingers, cuff,
// occlusions and alpha of the original walking and running figures.
const ink=(s,m,h)=>gradient([0,53,128,205,255],[[17,10,9],s,m,h,[248,239,225]]);
const palmInk={
 Light:ink([87,52,43],[190,133,111],[245,200,173]),
 Standard:ink([81,43,30],[173,111,76],[235,182,140]),
 Dark:ink([57,28,18],[117,65,43],[171,113,84]),
 Leather:ink([38,22,17],[80,49,35],[156,106,74]),
 Thief:ink([32,23,25],[62,44,40],[145,112,94]),
 Plated:ink([51,48,48],[126,120,115],[206,199,184]),
 Gilded:ink([88,56,19],[183,134,52],[249,216,130]),
 Corrigan:ink([32,27,22],[72,66,56],[166,151,129])
};
function mittInk(look){
 const {face,gloves,finish}=look;
 const open=['tunic','work','courier','embroidered','death','hood','robe'].includes(look.suit);
 if(gloves==='Bare'||gloves==='Outfit'&&open&&face!=='Standard')return palmInk[face];
 const colors=CutPlate.ramps[finish];
 if(gloves==='Plated'&&colors?.length){
  const key='Plated'+finish;
  return palmInk[key]??=ink(...colors.map(c=>c.match(/../g).map(v=>parseInt(v,16))))
 }
 return palmInk[gloves]
}
function stainPalms(frame,inks,hands,look){
 if(!inks)return;
 const {suit,sex,gloves}=look,{width:w,data:p}=frame;
 const bare=!['plate','knight','chain','gothic','milanese','sunburst','studded','leather'].includes(suit);
 const radius=sex==='w'?6.7:7.5;
 for(const hand of hands){
  if(!hand)continue;
  const [u,v]=hand;
  let sum=0,n=0;
  for(let y=v-4;y<=v+4;y++)for(let x=u-4;x<=u+4;x++){
   const i=4*(y*w+x);
   if(p[i+3]<105||(x-u)**2+(y-v)**2>18)continue;
   sum+=p[i]*.27+p[i+1]*.59+p[i+2]*.14;n++
  }
  if(n<5)continue;
  const l0=sum/n,midpoint=119+(l0-105)*.22;
  for(let y=v-10;y<=v+10;y++)for(let x=u-10;x<=u+10;x++){
   const i=4*(y*w+x);
   if(p[i+3]<16)continue;
   const dd=Math.hypot(x-u,y-v);
   let k=sat((radius+1-dd)/2.7);
   if(!k)continue;
   const r=p[i],g=p[i+1],b=p[i+2],l=r*.27+g*.59+b*.14;
   if(bare){
    const warm=sat((r-g-9)/15)*sat((g-b)/8);
    k*=.15+.85*Math.max(warm,sat((radius*.82-dd)/3))
   }
   const index=Math.max(0,Math.min(255,Math.round(midpoint+(l-l0)*(gloves==='Bare'?.81:1.28))));
   const row=inks[index];
   for(let j=0;j<3;j++)p[i+j]+=(row[j]-p[i+j])*k
  }
 }
}

/* Semantic finish masks retain painted detail when dye/material colors change. */
const PaintedCharacterView = (() => {
  const skin=[[1.03,1.05,1.08],[1,1,1],[.84,.81,.77],[.65,.58,.51],[.49,.41,.35]];
  const skinTones = Object.freeze([
    Object.freeze(['standard', 'Standard']),
    Object.freeze(['dark', 'Dark']),
    Object.freeze(['light', 'Light']),
  ]);
  // Numeric 1 was the default and left the source painting unchanged.
  const legacySkinTones = ['light', 'standard', 'standard', 'dark', 'dark'];
  const validSkinTone = tone => skinTones.some(([id]) => id === tone);
  function skinTone(tone, legacy) {
    if (validSkinTone(tone)) return tone;
    return Number.isInteger(legacy) ? legacySkinTones[legacy] || 'standard' : 'standard';
  }
  const shadeStops = [0, 70, 110, 155, 205, 245, 255];
  const skinRamps = {
    dark: [[25, 13, 11], [79, 42, 31], [119, 68, 49], [156, 98, 72], [194, 133, 104], [231, 174, 146], [245, 194, 166]],
    light: [[43, 23, 20], [113, 73, 61], [161, 111, 92], [211, 157, 133], [242, 199, 174], [253, 230, 214], [255, 238, 225]],
  };
  const luminance = (red, green, blue) => red * .2126 + green * .7152 + blue * .0722;
  const clamp = value => Math.max(0, Math.min(1, value));
  function shadeTable(positions, colors) {
    return Array.from({length:256}, (_, shade) => {
      if (shade >= positions.at(-1)) return colors.at(-1);
      const end = Math.max(1, positions.findIndex(stop => stop >= shade));
      const start = end - 1;
      const amount = (shade - positions[start]) / (positions[end] - positions[start]);
      return colors[start].map((channel, index) => channel + (colors[end][index] - channel) * amount);
    });
  }
  const skinTables = Object.fromEntries(Object.entries(skinRamps).map(([tone, colors]) =>
    [tone, shadeTable(shadeStops, colors)]));
  // The dark female identity has a deeper neutral-brown midtone than the
  // male painting. Match the arms to her cheek without recoloring the face.
  const darkWoman = shadeTable(shadeStops, [
    [24,13,9],[72,40,25],[108,65,40],[145,94,59],[187,129,91],[227,172,136],[243,192,159],
  ]);
  const hairStops = [0, 36, 64, 98, 147, 210];
  const hairRamps = {
    '#1a1412|#5c4a3e': [[17, 15, 15], [27, 24, 23], [42, 37, 34], [65, 57, 50], [104, 94, 82], [154, 144, 128]],
    '#3c1608|#c4602c': [[21, 11, 8], [54, 24, 14], [91, 38, 21], [133, 60, 34], [176, 92, 61], [224, 154, 110]],
    '#5c4418|#ecd08a': [[56, 44, 34], [86, 68, 50], [128, 104, 76], [180, 155, 112], [218, 196, 153], [239, 222, 187]],
    '#3e3e3e|#cfcfcf': [[33, 31, 29], [65, 62, 58], [108, 105, 100], [154, 151, 144], [199, 197, 191], [234, 233, 227]],
    '#8c8c8c|#ffffff': [[47, 46, 44], [95, 91, 86], [149, 146, 139], [191, 190, 182], [229, 226, 217], [250, 249, 243]],
    '#4a2c14|#bc8c56': [[26, 18, 13], [62, 43, 29], [100, 73, 50], [145, 106, 73], [187, 145, 111], [226, 190, 153]],
  };
  const hairTables = Object.fromEntries(Object.entries(hairRamps).map(([key, colors]) =>
    [key, shadeTable(hairStops, colors)]));
  function tintSkin(pixels, offset, table) {
    const red = pixels[offset], green = pixels[offset + 1], blue = pixels[offset + 2];
    // Preserve neutral eye highlights, cool edges and the dark hairline.
    const strength = Math.min(clamp((red - green - 8) / 13), clamp((green - blue - 3) / 13));
    if (!strength) return;
    const mapped = table[Math.round(luminance(red, green, blue))];
    for (let channel = 0; channel < 3; channel++) {
      const source = pixels[offset + channel];
      pixels[offset + channel] = source + (mapped[channel] - source) * strength;
    }
  }
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),valid=hex=>typeof hex==='string'&&/^#[0-9a-f]{6}$/i.test(hex);
  const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t),hex=a=>'#'+a.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
  const ramps=new Map();
  function ramp(palette){
    if(!palette||![palette.shadow,palette.mid,palette.light].every(valid))return null;
    const key=[palette.shadow,palette.mid,palette.light].join('|');if(ramps.has(key))return ramps.get(key);
    const stops=[0,48,128,205,255],colors=[[0,0,0],rgb(palette.shadow),rgb(palette.mid),rgb(palette.light),[255,255,255]],result=[];
    for(let l=0;l<256;l++){let i=0;while(i<3&&l>stops[i+1])i++;result.push(mix(colors[i],colors[i+1],(l-stops[i])/(stops[i+1]-stops[i])));}
    if(ramps.size>=32)ramps.delete(ramps.keys().next().value);ramps.set(key,result);return result;
  }
  function dye(color){if(!valid(color))return null;const c=rgb(color);return{shadow:hex(c.map(n=>n*.38)),mid:color,light:hex(mix(c,[255,255,255],.48))};}
  const actionRamps=new WeakMap();
  function enemyHands(frame, state) {
    if (state==='walk' || state==='run') return frame.sockets;
    const {leftPalm,rightPalm,leftForearm,rightForearm,...other} = frame.sockets;
    // Idle and action banks predate the anatomical convention in the
    // authored gait. Their hand and forearm attachments use opposite labels.
    return {...other,leftPalm:rightPalm,rightPalm:leftPalm,
      leftForearm:rightForearm || rightPalm,rightForearm:leftForearm || leftPalm};
  }
  function paintAction(pixels,masks,finish,keepTexture=false){
    let colors=actionRamps.get(finish);
    if(!colors){
      colors=finish.map(stops=>stops&&ramp({shadow:hex(stops[0]),mid:hex(stops[1]),light:hex(stops[2])}));
      actionRamps.set(finish,colors);
    }
    for(let i=0;i<pixels.length;i+=4){
      if(!pixels[i+3])continue;
      const id=Math.round(masks[i]/24);
      const shade=Math.round(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722);
      const color=(colors[id]||colors[7])[shade];
      // Enemy outfits use the full painted separation between cloth folds or
      // plate planes, including on the frames where body and costume are fit.
      const detail=keepTexture && id!==4 ? (shade-128)*(id===3?.35:.24) : 0;
      pixels[i]=color[0]+detail;pixels[i+1]=color[1]+detail;pixels[i+2]=color[2]+detail;
    }
  }
  function paintedHair(colors) {
    if (!Array.isArray(colors) || colors.length!==2 || !colors.every(valid) || colors[0]==='#2e1c10'&&colors[1]==='#8f5e34') return null;
    const table = hairTables[colors.join('|').toLowerCase()];
    return table ? {table} : {colors: colors.map(rgb)};
  }
  function tintHair(pixels,i,{table,colors}) {
    if (table) {
      const shade = Math.round(pixels[i] * .299 + pixels[i + 1] * .587 + pixels[i + 2] * .114);
      const mapped = table[shade];
      for (let channel = 0; channel < 3; channel++) pixels[i + channel] = mapped[channel];
      return;
    }
    const shade=Math.max(0,Math.min(1,(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722-22)/126));
    for(let c=0;c<3;c++) pixels[i+c]=pixels[i+c]*.18+(colors[0][c]+(colors[1][c]-colors[0][c])*shade)*.82;
  }
  function tintStrands(pixels, colors) {
    const dye = paintedHair(colors);
    if (!dye) return;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index+3]) tintHair(pixels,index,dye);
    }
  }
  function replaceHair(pixels, strands, masks, appearance, face, foreground) {
    const tint = paintedHair(appearance.hc);
    const protectedFace = facePixels(face);
    const braid = appearance.hairstyle === 'braid';
    const rear = [3,4,5].includes(face.direction);
    const rearward = face.direction >= 5 ? -1 : 1;
    const [cos, sin] = [Math.cos(face.angle || 0), Math.sin(face.angle || 0)];
    for (let i = 0; i < pixels.length; i += 4) {
      const coverage = strands[i + 3] / 255;
      if (!coverage || protectedFace?.(i/4)) continue;
      const material = Math.round(masks[i]/24);
      const part = component(masks,i);
      const oldHair = material === 10 && part === 7;
      const row = Math.floor(i / 4 / face.rowWidth) + .5 - face.y;
      const across = i / 4 % face.rowWidth + .5 - face.x;
      const x = (across * cos + row * sin) / face.width;
      const y = (row * cos - across * sin) / face.width;
      const nape = y > .84 && (rear ? Math.abs(x) < .72 : x * rearward > .16);
      const bareEdge = pixels[i + 3] < 240 && (y < .99 || braid && nape);
      const braidOverCollar = braid && rear && nape && material >= 1 && material <= 3 && ![8,9,10].includes(part);
      if (!oldHair && !bareEdge && !braidOverCollar) continue;
      if (tint) tintHair(strands, i, tint);
      if (foreground && nape) {
        foreground.set(strands.subarray(i, i + 4), i);
        continue;
      }
      const alpha = coverage + pixels[i + 3] / 255 * (1 - coverage);
      for (let c = 0; c < 3; c++) pixels[i+c] += (strands[i+c] - pixels[i+c]) * coverage / alpha;
      pixels[i + 3] = Math.round(alpha * 255);
    }
  }
  function compressHair(pixels, masks, face, fit) {
    if (!face || !fit) return;
    const cos = Math.cos(face.angle || 0), sin = Math.sin(face.angle || 0);
    const protectedFace = facePixels(face);
    for (let i = 0; i < pixels.length; i += 4) {
      if (!pixels[i + 3] || protectedFace?.(i/4)) continue;
      const material = Math.round(masks[i] / 24);
      if (masks[i + 3] >= 64 && (material !== 10 || component(masks,i) !== 7)) continue;
      const across = i / 4 % face.rowWidth + .5 - face.x;
      const row = Math.floor(i / 4 / face.rowWidth) + .5 - face.y;
      const x = (across * cos + row * sin) / face.width;
      const y = (row * cos - across * sin) / face.width;
      const width = fit.width + clamp(y / fit.depth) * .13;
      const pressure = clamp((Math.abs(x) - width) / .09) * clamp((fit.depth - y) / .29);
      pixels[i + 3] *= 1 - pressure;
    }
  }
  function facePixels(region){
    if(!region||region.direction===4)return null;
    const {x,y,width,direction,rowWidth,angle}=region;
    const side=direction===2||direction===6,rear=direction===3||direction===5;
    const shift=[0,-.18,-.31,-.52,0,.52,.31,.18][direction]*width;
    const rx=width*(rear?.29:side?.43:.52),ry=width*(rear?.47:.64),radians=angle||0;
    const c=Math.cos(radians),s=Math.sin(radians);
    return p=>{
      const px=p%rowWidth+.5-x,py=Math.floor(p/rowWidth)+.5-y;
      const dx=(px*c+py*s-shift)/rx,dy=(-px*s+py*c-width*.94)/ry;
      return dx*dx+dy*dy<1;
    };
  }
  function skinPixels(region, outfit) {
    if (!region?.palms) return null;
    const {x,y,width,rowWidth,direction,palms,collar,torso} = region;
    const profile = direction === 2 || direction === 6;
    const frontal = direction === 0 || direction === 4;
    const clothSleeves = outfit === 0 || outfit === 2;
    const shoulder = (torso?.[1] ?? y + width * 1.7);
    const wrist = Math.max(...palms.map(([, py]) => py));
    return index => {
      const px = index % rowWidth + .5, py = Math.floor(index / rowWidth) + .5;
      const offset = Math.abs(px - x), down = py - y;
      const neck = down > width * .25 && py < (collar?.[1] ?? y + width * 1.45) + width * .27;
      if (neck && offset < width * (profile ? .54 : .57)) return true;
      if (outfit > 2) return false;
      for (const [ax, ay] of palms) {
        const dx = px - ax, dy = py - ay;
        if (dx * dx + dy * dy < width * width * .23) return true;
        if (!clothSleeves || dy < -width * 1.85 || dy > 0) continue;
        const handOutside = Math.abs(ax - x) > width * (frontal ? 1.26 : 1);
        if (handOutside && Math.abs(dx) < width * .43 && offset > width * (frontal ? 1.16 : .83)) return true;
      }
      // The upper arm in a short-sleeved frontal pose sits outside the tunic.
      const outer = py < shoulder + width * .82 ? .98 : .88;
      return frontal && clothSleeves && py > shoulder + width * .22 && py < wrist + width * .17 &&
        offset > width * outer;
    };
  }
  // The neutral tunic and robe masks sometimes classify warm fabric flecks as skin.
  // Only bridge holes bracketed by cloth on the torso below the neckline.
  function wovenTorso(mask,region,outfit){
    if(!region?.torso || outfit>1)return null;
    const {rowWidth,width,torso,collar}=region;
    const reach=Math.max(1,Math.min(7,Math.ceil(width*.17)));
    const isCloth=p=>mask[p*4+3]>=64 && Math.round(mask[p*4]/24)===1;
    return p=>{
      const x=p%rowWidth,y=Math.floor(p/rowWidth);
      if(y<collar[1] || y>torso[1]+width*2.8 || Math.abs(x-torso[0])>width*1.38)return false;
      let left=false,right=false,above=false,below=false;
      for(let n=1;n<=reach;n++){
        left ||= x>=n && isCloth(p-n);right ||= x+n<rowWidth && isCloth(p+n);
        above ||= isCloth(p-n*rowWidth);below ||= isCloth(p+n*rowWidth);
        if(left && right || above && below)return true;
      }
      return false;
    };
  }
  function decodeMaterials(packed, length) {
    if (!packed) return null;
    const runs = atob(packed), result = new Uint8Array(length);
    let offset = 0;
    for (let i = 0; i < runs.length; i++) {
      const run = runs.charCodeAt(i), end = offset + (run & 63) + 1;
      result.fill(run >> 6, offset, end);
      offset = end;
    }
    if (offset !== length) throw Error('Material matte does not match the painted frame');
    return result;
  }
  function actionMaterialOwners(mask) {
    const owners = new Uint8Array(mask.length/4);
    for (let pixel=0;pixel<owners.length;pixel++) {
      const offset=pixel*4;
      if (mask[offset+3]<64) continue;
      const material=Math.round(mask[offset]/24);
      if (material===1) owners[pixel]=1;
      if (material===4) owners[pixel]=2;
    }
    return owners;
  }
  function tintPixels(pixels,masks,a,dyeHair=true,face=null,materials=null){
    if(pixels.length!==masks.length)throw Error('Painted color/mask dimensions differ');
    const hair=dyeHair?paintedHair(a.hc):null,faceArea=facePixels(face);
    const outfit=(a.combo-1)%5,mat=a.armorMaterial,cloth=ramp(a.cloth?dye(a.cloth):mat?.family==='cloth'?mat.palette:null),leather=ramp(mat?.family==='leather'?mat.palette:null),metal=ramp(mat?.family==='metal'?mat.palette:a.metal?dye(a.metal):null),gloves=ramp(a.handMaterial?.palette),boots=ramp(a.footMaterial?.palette);
    const tone = validSkinTone(a.skinTone) ? a.skinTone : null;
    const table = tone === 'dark' && a.combo > 5 ? darkWoman : skinTables[tone];
    const legacy = skin[a.skin] || skin[1];
    const clothHoles = !materials && cloth && wovenTorso(masks,face,outfit);
    const skinArea = table || clothHoles ? skinPixels(face, outfit) : null;
    for(let i=0;i<pixels.length;i+=4){if(!pixels[i+3])continue;
      const owner=materials?.[i/4];
      if(owner===1 || owner===2) {
        const paint=owner===1?cloth:table;
        if(paint) {
          const color=paint[Math.round(luminance(pixels[i],pixels[i+1],pixels[i+2]))];
          for(let c=0;c<3;c++)pixels[i+c]=color[c];
        } else if(owner===2 && !tone) {
          for(let c=0;c<3;c++)pixels[i+c]*=legacy[c];
        }
        continue;
      }
      if(masks[i+3]<64)continue;
      const inFace=!owner&&faceArea?.(i/4),part=component(masks,i);
      let id=inFace?4:Math.round(masks[i]/24);
      if(owner===3 && (id===1||id===4||id===8&&!gloves))continue;
      if(id===4 && !inFace && clothHoles && !skinArea?.(i/4) && clothHoles(i/4))id=1;
      if(id===10&&part===7&&hair){tintHair(pixels,i,hair);continue;}if(part===11&&pixels[i]-pixels[i+2]>28&&pixels[i]>pixels[i+1])continue;if(id===4||id===8&&!gloves&&outfit<3){
      if (table && (inFace || skinArea?.(i/4) || !skinArea && !face)) tintSkin(pixels, i, table);
      else if (!tone) for(let c=0;c<3;c++)pixels[i+c]*=legacy[c];
      continue;
    }const colors=id===1?cloth:id===2?leather:id===3?metal:id===8?gloves||(outfit===4?metal:null):id===9||id===6&&part===9?boots||(outfit===4?metal:null):null;if(!colors)continue;
      const light=Math.max(0,Math.min(255,Math.round(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722))),mapped=colors[light];for(let c=0;c<3;c++)pixels[i+c]=pixels[i+c]*.08+mapped[c]*.92;
    }return pixels;
  }
  /* Camera yaw labels differ from clockwise screen-facing indices. */
  function sourceDirection(direction,art){return art?.sourceDirections?.indexOf(direction)??direction;}
  function state(a,row){let value=row===23?'sit':row===22?'block':row===20?'hit':row===19?'fall':row<0?'idle':row<5?'walk':row<10?'run':row<13?'swing':row<16?'thrust':'cast';
    if(['swing','thrust','cast'].includes(value)){if(a.wpn===27||a.wkind==='crossbow')value='crossbow';else if(a.wkind==='bow')value='bow';else if(a.wkind==='book')value='book';else if(value!=='cast'&&['long','staff'].includes(a.wkind))value+='two';}return value;
  }
  function slotSources(a,art=typeof ArtData!=='undefined'?ArtData.painted:null){
    const build=Number.isInteger(a.build)&&a.build>=0&&a.build<3?a.build:0,sex=Math.floor((a.combo-1)/5),profile=sex*3+build;
    if(art?.slots){const gear=a.gear||{},catalog=art.slots[profile]||{};return[['hands',8,'handMaterial'],['feet',9,'footMaterial'],['cloak',10,'cloakMaterial']].flatMap(([slot,id,key])=>{const bank=catalog[slot]?.[gear[slot]];return bank?[{id,slot,bank,material:a[key],outfit:(a.combo-1)%5}]:[];});}
    const base=sex*15+build*5,outfit=(a.combo-1)%5;return[['handMaterial',8],['footMaterial',9]].filter(([key])=>a[key]).map(([key,id])=>({id,index:base+(a[key].family==='metal'?4:2)+1,outfit:a[key].family==='metal'?4:2})).filter(s=>s.outfit!==outfit);
  }
  const component=(mask,i)=>Math.round((mask[i+2]||mask[i])/24);
  function fitCarry(bounds,grip,hand,angle,scale,preferredFlip){
    const c=Math.cos(angle),s=Math.sin(angle),candidates=[preferredFlip,!preferredFlip].map(flip=>{
      let fit=scale;for(const x of [bounds[0],bounds[2]])for(const y of [bounds[1],bounds[3]]){const dx=((x-grip[0])*c-(y-grip[1])*s)*(flip?-1:1),dy=(x-grip[0])*s+(y-grip[1])*c;fit=Math.min(fit,dx>0?(293-hand[0])/dx:dx<0?(hand[0]-7)/-dx:Infinity,dy>0?(443-hand[1])/dy:dy<0?(hand[1]-7)/-dy:Infinity);}return{flip,scale:Math.max(0,fit)};
    });return candidates[0].scale>=scale?candidates[0]:candidates.sort((a,b)=>b.scale-a.scale)[0];
  }
  return{decodeMaterials,actionMaterialOwners,tintPixels,tintStrands,replaceHair,compressHair,paintAction,enemyHands,state,sourceDirection,slotSources,component,fitCarry,dyePalette:dye,skinTone,skinTones};
})();

const CharacterIdentity=(()=>{
  const palettes=PaintedCharacterView;
  const hairColors = [['#1a1412','#5c4a3e'],['#2e1c10','#8f5e34'],['#3c1608','#c4602c'],
    ['#5c4418','#ecd08a'],['#3e3e3e','#cfcfcf'],['#8c8c8c','#ffffff'],['#4a2c14','#bc8c56']];
  const projections = {Portrait:0,S:1,SE:2,E:3,NE:4,N:5,NW:4,W:3,SW:2};
  const headPath = (look,cut) => 'folio/people/'+(look.sex === 'w' ? 'woman' : 'man')+'-'+look.shade+'-'+cut+'-'+look.hat+'.webp';
  function paths(look) {
    const files = [headPath(look,look.cut)];
    if (look.named) files.push('roster/images/turn-'+look.named+'.webp');
    if (look.cut !== 'bald' && !['head-1','head-3'].includes(look.hat) && look.tone!=='Brown')
      files.push(headPath(look,'bald'));
    return files;
  }
  const rgb=value=>typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value)
    ? [1,3,5].map(k=>parseInt(value.slice(k,k+2),16)) : null;
  const clamp=v=>Math.min(1,Math.max(0,v));
  function ramp(palette) {
    if(!palette) return null;
    const colors=[palette.shadow,palette.mid,palette.light].map(rgb);
    return colors.every(Boolean)?colors:null;
  }
  // Preserve W26 highlight rolloff and the authored contrast of each metal.
  function material(p,i,l,colors,amount) {
    const v=clamp((l-18)/190)*2, k=v<1?0:1;
    for(let q=0;q<3;q++) {
      const base=colors[k][q]+(colors[k+1][q]-colors[k][q])*(v-k);
      const shade=base*(.45+.55*clamp(l/27))+(255-base)*clamp((l-210)/46);
      p[i+q]+=(shade-p[i+q])*amount*.93;
    }
  }
  function colorGarment(frame,m,look) {
    if (travelFabric(frame,m,look)) return;
    const metal=['chain','plate','knight','sunburst','gothic','milanese'].includes(look.suit);
    const leather=['leather','studded'].includes(look.suit);
    const robe=['robe','hood'].includes(look.suit);
    const linen=look.suit==='work',courier=look.suit==='courier';
    const colors=ramp(look.armorPalette || (metal && look.metal ? palettes.dyePalette(look.metal) : null));
    const tint=rgb(look.dye);
    if (look.suit==='death' || (metal||leather ? !colors : !tint&&!colors)) return;
    const {width:w,height:h,data:p}=frame;
    const start=linen?.064:.13, end=robe?.888:metal?(look.suit==='chain'?.81:1.24):linen?.65:courier?.59:.443;
    // Keep the original normalized comparison, including fractional pose offsets.
    for(let y=0;y<h;y++) {
      const v=(y-m.y)/m.bodyHeight;
      if (v<start || v>end) continue;
      for(let x=0,i=y*w*4;x<w;x++,i+=4) {
        if (p[i+3]<20) continue;
        const u=Math.abs(x-m.x)/m.bodyHeight;
        if (!linen && v<.194 && u<.064) continue;
        const r=p[i],g=p[i+1],b=p[i+2],l=.27*r+.59*g+.14*b;
        const skin=r-b>36 && r-g>18 && g-b>6;
        if (tint && (linen || courier)) {
          // W26 canvas is warm ivory, not the neutral grey of the tunic.
          // Keep the deep leather belt, shoulder strap and the exposed arms.
          const shoulder=linen?1:clamp((v-.112)*28);
          const hue=linen ? clamp((66-r+g)/20)*clamp((97-r+b)/28)*clamp((l-66)/32) :
            clamp((21-r+g)/13)*clamp((51-r+b)/22);
          const skinHold=!linen ? 0 : ((v>.31 && u>.084) || v>.48) ? clamp((r-g-19)/15)*clamp((r-2*g+b+1)/13) : clamp((r-g-31)/12)*clamp((r-2*g+b-10)/10);
          const area=shoulder*hue*(1-skinHold);
          for(let q=0;q<3;q++) {
            const dye=linen ? .208+tint[q]/331 : .104+tint[q]/102;
            p[i+q]+=area*(l*dye-p[i+q]);
          }
          continue;
        }
        if (skin || r-b>47 || l>235 && !metal) continue;
        if (metal || leather) {
          const area=metal?clamp((39-r+b)/16):clamp((r-b-8)/15)*clamp((44-r+b)/15);
          if (area) material(p,i,l,colors,area);
        } else {
          // Warm areas are the skin, belt, hair, toggles and braid. Restrict
          // dye to cool or neutral woven areas, leaving embroidery legible.
          const area=clamp((b-r+32)/20)*clamp((229-l)/48)*clamp((l-18)/24);
          if (tint) {
            for(let q=0;q<3;q++) p[i+q]+=area*(l*(.26+tint[q]/136)-p[i+q]);
          } else material(p,i,l,colors,area);
        }
      }
    }
  }
  function finish(canvas,look,heading,options={}) {
    const g=canvas.getContext('2d'), frame=g.getImageData(0,0,canvas.width,canvas.height);
    const m=measure(frame,heading,options);
    if (!m) return false;
    colorGarment(frame,m,look);
    g.putImageData(frame,0,0);
    return true;
  }
  function crown(out,look) {
    const colors=ramp(look.headPalette);
    if (!colors || !['steel','head-5'].includes(look.hat)) return;
    const g=out.getContext('2d'),frame=g.getImageData(0,0,256,320),p=frame.data;
    for(let i=0;i<p.length;i+=4) {
      const r=p[i],green=p[i+1],b=p[i+2],l=.27*r+.59*green+.14*b;
      if (p[i+3]<24 || i/1024>178 || r-b>24 || l<38) continue;
      material(p,i,l,colors,clamp((28-r+b)/15));
    }
    g.putImageData(frame,0,0);
  }
  const cache = new Map();
  const blank = (width,height) => Object.assign(document.createElement('canvas'),{width,height});
  function cell(source,index) {
    const out = blank(256,320);
    out.getContext('2d').drawImage(source,(index%3)*256,Math.floor(index/3)*320,256,320,0,0,256,320);
    return out;
  }
  function dyeHair(out,control,colors) {
    // Isolate the difference against the identical shaved skull and headwear.
    // Exclude small codec deltas on the face and the edge of the hat.
    const g = out.getContext('2d'), frame = g.getImageData(0,0,256,320);
    const base = control.getContext('2d').getImageData(0,0,256,320).data;
    tintHairLayer(frame.data,base,colors);
    g.putImageData(frame,0,0);
  }
  function tintHairLayer(p,base,colors) {
    const dyed = new Uint8ClampedArray(p);
    palettes.tintStrands(dyed,colors);
    for (let i=0;i<p.length;i+=4) {
      if (!p[i+3]) continue;
      const delta = Math.max(Math.abs(p[i+3]-base[i+3]),Math.abs(p[i]-base[i]),Math.abs(p[i+1]-base[i+1]),Math.abs(p[i+2]-base[i+2]));
      const t = Math.min(1,Math.max(0,(delta-14)/22));
      for (let c=0;c<3;c++) p[i+c] += (dyed[i+c]-p[i+c])*t;
    }
  }
  function measure(frame,heading,seat={}) {
    const {width:w,height:h,data:p} = frame;
    const [l,t,r,b] = seat.bounds || [0,0,w,h];
    const front = projections[heading] === 1 || projections[heading] === 5;
    const minRun=Math.max(3,(seat.bodyHeight || (b-t)*.68)*.054);
    let top=b,bottom=t,first;
    scan: for (let y=t;y<b;y++) {
      let run=0;
      for (let x=l;x<r;x++) {
        if (p[(y*w+x)*4+3]<105) {run=0;continue;}
        top=Math.min(top,y);
        bottom=y;
        run++;
        if (!first && run >= minRun) {
          let end=x;
          while(end+1<r && p[(y*w+end+1)*4+3]>=105) end++;
          first={x:(x-run+1+end)/2,y};
          // Only poses without a registered height need the lowest opaque row.
          if (seat.bodyHeight) break scan;
        }
      }
    }
    if (!first) return null;
    const height=seat.bodyHeight || bottom-top+1;
    const size=seat.h || height*(heading==='Portrait'?.142:front?.182:.175);
    const y=seat.y ?? Math.max(top,first.y-size*.10);
    // Use crown runs above shoulder level. Hands and tools can cross the
    // row, so accept only contiguous runs near the expected skull.
    const guess=seat.x ?? first.x;
    let total=0,n=0;
    for (let j=Math.ceil(y+.12*size);j<y+.51*size;j++) {
      let a=Math.round(guess),z=a;
      if (p[(j*w+a)*4+3]<95) continue;
      while(a>l && p[(j*w+a-1)*4+3]>95) a--;
      while(z+1<r && p[(j*w+z+1)*4+3]>95) z++;
      if (z-a > size*.38 && z-a < size*1.15) {total+=(a+z)/2;n++;}
    }
    return {x:seat.x ?? (n ? total/n : guess),y,h:size,bodyHeight:height,angle:seat.angle || 0};
  }
  function namedHead(image,index,heading,name) {
    const out=blank(248,344),g=out.getContext('2d');
    g.drawImage(image,(index-1)*248,0,248,344,0,0,248,344);
    const frame=g.getImageData(0,0,248,344);
    const seat=measure(frame,heading);
    if (!seat) return null;
    // Preserve the entire head, including facial hair and spectacles.
    const plume=name==='scrivener-hale-quarto';
    const beard=['old-pell-marrow','oswin-gale'].includes(name) && index<=3;
    // W33 Hale Quarto has an asymmetric plume and a raised crown.
    // The two long beards continue below the jaw to the chest.
    const x=plume?[129,126,123,124,124][index-1]:seat.x;
    const y=seat.y+(plume?15:0),h=seat.h;
    const p=frame.data;
    for (let i=0;i<p.length;i+=4) {
      const v=(Math.floor(i/992)-y)/h, u=Math.abs((i/4%248)-x)/h;
      let fade=Math.min(1,(1.09-v)*14,((plume?.95:.6)-u-Math.max(0,v-.62)*(plume?1.3:.62))*24);
      if (beard && v>.68 && v<2.1) {
        const dx=(i/4%248-x)/h;
        const center=[0,.19,.43][index-1]+[.03,.09,.04][index-1]*(v-1);
        const edge=.23-Math.max(0,v-1)*.13;
        const strand=Math.min(1, (edge-Math.abs(dx-center))*30, ((index===3?1.67:2.00)-v)*10);
        fade=Math.max(fade,strand);
      }
      p[i+3]*=Math.max(0,fade);
    }
    g.putImageData(frame,0,0);
    return {image:out,x,y,h};
  }
  function head(look,heading) {
    const index=projections[heading];
    const useNamed=index>0 && look.named;
    const files=paths(look);
    const key=[index,...files,look.colors,JSON.stringify(look.headPalette)].join('|');
    if (cache.has(key)) return cache.get(key);
    const images=files.map(file=>CharacterBank.image(file));
    if (images.some(im=>!im)) return null;
    let projection;
    if (useNamed) projection=namedHead(images[1],index,heading,look.named);
    else {
      const tinted = images.length > (look.named?2:1);
      const isolated=tinted || (look.headPalette && ['steel','head-5'].includes(look.hat));
      const out=isolated ? cell(images[0],index) : images[0];
      if (tinted) dyeHair(out,cell(images.at(-1),index),look.colors);
      if (isolated) crown(out,look);
      // Native W26 seat in each 256 x 320 cell. The collar height changes
      // with elevation, never with cut, hair color or cap.
      projection={original:tinted?files[0]:null,cell:index,image:out,x:128,y:88,index:isolated?null:index,h:look.sex==='w'?134:144};
    }
    // Bank owns the large source pages and their memory budget. Retain
    // only the derived single-projection canvases.
    if (projection?.index==null) {
      if (cache.size>=40) cache.delete(cache.keys().next().value);
      cache.set(key,projection);
    }
    return projection;
  }
  function paintSkin(frame,seat,look,heading) {
    if (look.shade==='standard') return;
    const {width:w,data:p}=frame;
    const mask=new Uint8ClampedArray(p.length);
    // The warm edge through the neck, wrists and hands is separate from
    // the already painted whole face. Keep leather, trim and boots.
    for (let i=0;i<p.length;i+=4) {
      if (p[i+3]<20) continue;
      const y=(Math.floor(i/4/w)-seat.y)/seat.bodyHeight;
      const x=Math.abs(i/4%w-seat.x)/seat.bodyHeight;
      const neck=y>=.10 && y<.24 && x<.075;
      if (seat.armedAction) {
        // Registered palms cross the shirt and rise above the brow. Include
        // their warm pixels even when the projected wrist crosses the belt.
        const r=p[i],g=p[i+1],b=p[i+2];
        if(r<76||r-g<11||g-b<4||r-b<24||g-b>(r-g)*1.65)continue;
        const dx=i/4%w,dy=Math.floor(i/4/w),radius=seat.bodyHeight*.076;
        const near=([a,b])=>(dx-a)**2+(dy-b)**2<radius*radius;
        const palm=seat.grips.some(near)||seat.free&&near(seat.free);
        const arm=y<.66 && (y>.27||x>.105) && (x>.07||y<.405||r>130) &&
          (r-g>22&&g-b>8||r>154);
        if(!neck&&!palm&&!arm)continue;
        mask[i]=96;mask[i+3]=255;
        continue;
      }
      if (y<.10 || y>.66 || !neck && (y<.28 || x<.06 && y>.37)) continue;
      // W23 has fixed lowered palms. Restrict the arm mask to that
      // silhouette so warm embroidery, the belt and trousers keep their paint.
      if(heading==='Portrait'&&!neck){
        const u=x/(1+.075*(look.build||0));
        const forearm=y>=.345&&y<.405&&u>.118&&u<.211;
        const palm=y>=.405&&y<.492&&u>.083&&u<.232;
        if(!forearm&&!palm)continue;
      }
      const r=p[i],green=p[i+1],b=p[i+2];
      if (look.suit==='work' && (r-green<38 || r-green<(green-b)*1.35)) continue;
      if (r>83 && r-b>37 && r-green>19 && green-b>6 && green-b<(r-green)*1.32) {
        mask[i]=96;
        mask[i+3]=255;
      }
    }
    palettes.tintPixels(p,mask,{combo:look.sex==='w'?6:1,skinTone:look.shade},false);
  }
  // Source pixels in a 384 x 376 W33 activity cell. The topmost opaque
  // run is a foot on a prone body and a hand during the rescue gesture.
  function activitySeat(look,heading,seat) {
    const {activity,phase}=seat;
    const d=projections[heading]-1, female=look.sex==='w';
    const sign=heading.includes('W')?-1:1;
    let a;
    if (activity==='fall' && phase>=2) {
      const last=phase===3;
      if (last) a=female ? [[191,299],[216,293],[258,285],[230,261],[204,259]] :
        [[192,297],[226,284],[262,274],[238,251],[192,235]];
      else a=female ? [[191,226],[230,211],[223,211],[267,210],[229,210]] :
        [[188,224],[240,222],[262,223],[267,212],[204,206]];
      const tunic=['tunic','work','courier','embroidered'].includes(look.suit);
      if (female && !last) {
        // The two hands and hooded shoulders are appreciably lower in
        // this projection than on the plate and mail controls.
        a=tunic?[[187,239],[224,235],[226,234],[266,220],[223,224]]:
          [[191,226],[230,224],[223,224],[267,216],[229,218]];
      }
      if (last && female) a[4]=[205,244];
      if (!last && !female) a[4]=[204,216];
      const h=female?44:49;
      const angle=[0,.16,.42,.24,0][d]*sign*(last?1:.55);
      return {...seat,x:192+sign*(a[d][0]-192)+Math.sin(angle)*h/2,
        y:a[d][1]-h/2,h,angle,overlay:true,visible:d===4?.53:d===3?.69:1.1};
    }
    if (activity==='rescue' && (phase===1 || phase===2)) {
      a=female ? [181,177,194,197,207] : [179,174,177,192,201];
      return {...seat,x:192+sign*(a[d]-192),y:(female?112:102)-(d>1?5:0),h:female?44:49,overlay:true};
    }
    if (activity==='swim') return {...seat,h:female?49:53,overlay:true};
    return seat;
  }
  // Remove original loose hair only where it extends into empty space
  // behind the moving neck. A neutral metal or cloth edge stops the cut.
  function trailingHair(frame,m,heading) {
    const d=projections[heading];
    if (d!==3) return;
    const side=heading.includes('W')?1:-1;
    const {x,y,h}=m;
    const p=frame.data;
    for (let j=Math.max(0,Math.floor(y+h*.28));j<Math.min(frame.height,y+h*1.64);j++) {
      const v=(j-y)/h;
      const edge=v<.85?.46:.48+(v-.85)*.35;
      for(let k=Math.round(h*1.58);k>h*edge;k--) {
        const i=Math.round(x+k*side);
        if (i<0||i>=frame.width) continue;
        const q=(j*frame.width+i)*4;
        if(p[q+3]<16) continue;
        const r=p[q],g=p[q+1],b=p[q+2];
        if (p[q+3]>90 && (r-g<4 || g-b<0 || r>182 || r-b>78)) break;
        p[q+3]=0;
      }
    }
  }
  // W33 supplies complete unarmed turns for both Marigold guides. Keep
  // the rope, satchel and collar on their original paintings at rest.
  function guideTurn(g,look,heading,frame,turn) {
    const {width:w,height:h,data:p}=frame;
    let bottom=h-1,top=0;
    const occupied=y=>{for(let x=0;x<w;x++) if(p[(y*w+x)*4+3]>120) return true;return false};
    while(bottom>0 && !occupied(bottom))bottom--;
    while(top<bottom && !occupied(top))top++;
    const scale=(bottom-top+1)/(look.sex==='w'?282:300);
    const index=projections[heading]-1;
    g.save();
    g.resetTransform();
    g.clearRect(0,0,w,h);
    g.translate(w/2,bottom+1);
    g.scale(heading.includes('W')?-scale:scale,scale);
    g.drawImage(turn,index*248,0,248,344,-124,-335,248,344);
    g.restore();
  }
  // The W33 Tamsin coil follows the shoulder on all five elevations.
  // These are per-projection outlines in the named sheet, including the
  // hollow between the two sides of the loop in profile.
  const coil=[
    [124,54,[80,112,87,100,97,94,108,99,115,124,112,150,105,162,97,163,101,140,102,127,96,112,88,107]],
    [370,54,[325,123,328,110,335,102,344,99,356,103,368,117,372,138,367,157,357,164,349,163,357,146,357,130,351,119,339,112,331,115]],
    [622,54,[590,149,588,129,594,113,604,103,615,99,629,104,640,116,647,132,645,149,638,162,634,153,637,133,631,120,619,115,608,119,601,135,601,151,605,160,596,162]],
    [871,54,[861,162,856,144,857,125,865,110,879,100,889,101,902,111,902,120,892,115,883,118,874,130,869,151,870,163]],
    [1117,54,[1128,165,1123,147,1125,122,1133,104,1144,96,1154,104,1146,108,1139,124,1136,143,1138,162]]
  ];
  // Separate trim for the mariner's higher, more compact coil.
  const marinerCoil=[
    [124,54,[89,115,93,105,101,98,110,103,117,119,117,137,111,150,101,150,105,131,102,115,96,110]],
    [372,54,[329,117,335,105,346,99,358,104,369,119,370,137,362,152,352,150,357,131,349,114,340,111]],
    [620,54,[595,143,591,127,594,112,606,102,619,99,632,107,644,125,643,143,636,153,634,133,627,116,616,112,605,119,602,134,606,146]],
    [868,54,[858,151,856,131,862,113,877,101,887,104,894,114,882,111,874,119,868,137,868,152]],
    [1116,54,[1126,151,1123,139,1125,119,1131,105,1142,100,1150,106,1141,111,1136,126,1136,149]]
  ];
  function tamsinCoil(g,heading,m,turn,named) {
    const [u,v,points]=(named==='tamsin-mariner'?marinerCoil:coil)[projections[heading]-1];
    const sign=heading.includes('W')?-1:1;
    const scale=m.bodyHeight*.86/282;
    g.save();
    g.resetTransform();
    g.translate(m.x-[0,0,0,2,2,0][projections[heading]]*sign*(m.bodyHeight/182),m.y+m.bodyHeight*.021);
    g.scale(sign*scale,scale);
    g.translate(-u,-v);
    g.beginPath();
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();
    g.clip();
    g.drawImage(turn,0,0);
    g.restore();
  }
  // Transfer a clear fold from immediately below any hair baked across
  // the shoulder. Keep skin, belt and the transparent outer edge intact.
  function clearLocks(frame,m,look) {
    if (look.sex!=='w' || !['work','courier','tunic','embroidered'].includes(look.suit)) return;
    const {width:w,height:h,data:p}=frame;
    const H=m.bodyHeight, max=Math.min(h,Math.ceil(m.y+.291*H));
    for(let y=Math.max(0,Math.floor(m.y+.135*H));y<max;y++){
      for(let x=Math.max(0,Math.floor(m.x-.092*H));x<Math.min(w,m.x+.092*H);x++){
        const i=(y*w+x)*4;
        if(p[i+3]<85 || p[i]>98 || p[i]-p[i+1]<6 || p[i]-p[i+2]>49) continue;
        const j=(Math.floor(m.y+.313*H+(y%5))*w+x)*4;
        if(p[j+3]<192 || p[j]-p[j+1]>36 || p[j]-p[j+2]>70 || p[j]<44) continue;
        const shadow=.78+.22*clamp((y-m.y-.17*H)/(.12*H));
        for(let q=0;q<3;q++)p[i+q]=p[j+q]*shadow;
      }
    }
  }
  function apply(canvas,look,heading,seat={}) {
    const deckhand=look.named==='tamsin'||look.named==='tamsin-mariner';
    const guide=!look.right && !look.left && ((deckhand && look.suit==='work') || (look.named==='reid-wagner' && look.suit==='courier'));
    const travel=guide && ['turn','walk','run'].includes(seat.activity);
    const turn=travel && CharacterBank.image('roster/images/turn-'+look.named+'.webp');
    if (travel && !turn) return false;
    const projection=head(look,heading);
    if (!projection) return false;
    const g=canvas.getContext('2d');
    const frame=g.getImageData(0,0,canvas.width,canvas.height);
    if (turn && seat.activity==='turn') {
      guideTurn(g,look,heading,frame,turn);
      return true;
    }
    seat=activitySeat(look,heading,seat);
    const m=seat.h && Number.isFinite(seat.x) && Number.isFinite(seat.y) ?
      {...seat,bodyHeight:seat.bodyHeight || seat.h*5.6} : measure(frame,heading,seat);
    if (!m) return true;
    if (['turn','walk','run'].includes(seat.activity)) clearLocks(frame,m,look);
    m.hands=seat.hands;m.soles=seat.soles;
    if (look.sex==='w' && heading!=='Portrait' && seat.activity!=='run') trailingHair(frame,m,heading);
    if (!seat.skinPainted && !seat.skipFinish && !seat.overlay) colorGarment(frame,m,look);
    if (!seat.skinPainted) paintSkin(frame,m,look,heading);
    if (seat.inks) stainPalms(frame,seat.inks,seat.hands,seat.outfit);
    // The regular gait and armed renderers already compose the fitted cloak.
    // Give the remaining painted poses the same mantle using their own torso fit.
    if (look.cloak === 'mark' && seat.markMantle &&
        !CharacterArmed.markMantle(frame, m, look, heading, seat.markMantle)) return false;
    const {x,y,h}=m,angle=m.angle||0;
    // Save the already tinted near hand before applying the head. A source
    // sheet stamp here would reintroduce the original skin and hair.
    const foreground=[];
    if(seat.grips)for(const [u,v] of seat.grips){
      if(Math.abs(u-x)>h*1.45||v>y+1.5*h)continue;
      const rear=heading==='NW'||heading==='N'||heading==='NE';
      // Preserve the contact patch at the string even on a rear draw,
      // where the rest of the hand is correctly hidden by the head.
      const r=rear&&v>=y+h*.35?5:Math.ceil(h*.31);
      const patch=blank(r*2,r*2),ctx=patch.getContext('2d');
      ctx.putImageData(frame,r-Math.round(u),r-Math.round(v));
      foreground.push({patch,u:Math.round(u),v:Math.round(v),r});
    }
    const cos=Math.cos(angle),sin=Math.sin(angle);
    if (!seat.headless && !seat.overlay) {

      const p=frame.data,w=frame.width;
      const rear=projections[heading]>=4;
      for(let j=Math.max(0,Math.floor(y-h*.32));j<Math.min(frame.height,y+h*1.3);j++) {
        for(let i=Math.max(0,Math.floor(x-h*1.4));i<Math.min(w,x+h*1.4);i++) {
          const k=(j*w+i)*4;
          if(!p[k+3]) continue;
          const v=((j-y)*cos-(i-x)*sin)/h;
          const u=Math.abs(((i-x)*cos+(j-y)*sin)/h);
          // Leave the supporting collar and taper into the nape.
          if (v<-.17 || u>(seat.activity==='run'?.47:.65)) continue;
          if(seat.raised){
            const [a,b]=seat.raised,[u0,v0]=seat.grips[0],dx=u0-a,dy=v0-b;
            const t=clamp(((i-a)*dx+(j-b)*dy)/(dx*dx+dy*dy||1));
            if((i-a-dx*t)**2+(j-b-dy*t)**2<(look.sex==='w'?9:12)**2)continue;
          }
          const seam=(rear?.68:.74)-Math.max(0,u-.23)*.44;
          const fade=Math.min(1,Math.max(0,(v-seam+.08)*12));
          p[k+3]*=fade;
        }
      }
    }
    if (!seat.skinPainted || !seat.headless) g.putImageData(frame,0,0);
    if (turn && deckhand) tamsinCoil(g,heading,m,turn,look.named);
    // getImageData and putImageData operate in device pixels. The source
    // crop can leave its westward reflection on the context. Applying it
    // twice puts the replacement neck on the opposite side of the cell.
    g.save();
    g.resetTransform();
    if (seat.s && projection.index!=null && !heading.includes('W') && !angle) {
      const i=projection.index, s=seat.s;
      g.drawImage(projection.image,i%3*256,Math.floor(i/3)*320,256,320,x-64*s,y-44*s,128*s,160*s);
      g.restore();
      return true;
    }
    g.translate(x,y);
    g.rotate(angle);
    if (seat.visible) {
      g.beginPath();g.rect(-2*h,-h,4*h,(1+seat.visible)*h);g.clip();
    }
    const scale=seat.s && !look.named ? seat.s/2 : h/projection.h;
    g.scale(heading.includes('W')?-1:1,1);
    const {image,index,original,cell:slot}=projection;
    if (original) {
      // Preserve the exact native head alpha while changing hair color.
      g.drawImage(CharacterBank.image(original),slot%3*256,Math.floor(slot/3)*320,256,320,-128*scale,-88*scale,256*scale,320*scale);
      g.globalCompositeOperation='source-atop';
    }
    if (index!=null) g.drawImage(image,index%3*256,Math.floor(index/3)*320,256,320,-128*scale,-88*scale,256*scale,320*scale);
    else g.drawImage(image,-projection.x*scale,-projection.y*scale,image.width*scale,image.height*scale);
    g.restore();
    for(const {patch,u,v,r} of foreground){
      g.save();g.resetTransform();g.beginPath();g.arc(u,v,r,0,2*Math.PI);g.clip();
      g.drawImage(patch,u-r,v-r);g.restore();
    }
    return true;
  }
  const riders=new WeakMap();
  return {paths,apply,measure,hairColors,tintHairLayer,material};
})();
const CharacterArmed=(()=>{
// W26. Facing order from W21. Reverse the opposite diagonal at the complementary step.
const fabric={
 wool:[.93,.86,.87],travelling:[1.16,1.02,.69],silk:[1.71,1.53,1.73],
 kraken:[.83,1,.86],road:[1.57,1.31,1.13],scribe:[1.07,.83,.67],storm:[.78,.89,1.1]
};
const sat=x=>Math.max(0,Math.min(1,x));
function finish(data,width,height,row,angle){
 const d=data.data,id=row.key,armour=id==='knight',target=fabric[id];
 for(let j=0;j<width*height;j++){
  const k=j*4;
  if(d[k+3]===0)continue;
  const r=d[k],g=d[k+1],b=d[k+2],l=.27*r+.59*g+.14*b;
  if(row.layout==='metal'){
   // The fixed frontal harness has a leather belt, uncovered neck and hair over both shoulders.
   const x=Math.abs(j%width-212),y=Math.floor(j/width),woman=row.body==='Woman';
   const neck=woman?198:157;
   if(y<neck-Math.min(13,x*.28))continue;
   const belt=(woman?337:317)-.17*x;
   if(x<(woman?47:55)&&Math.abs(y-belt)<(x<13?12:10))continue;
   const chroma=r-b,area=sat((49-chroma)/17);
   if(!area)continue;
   const edge=armour?sat((chroma-21)/14)*sat((l-53)/49):0;
   const ramp=row.ramps[angle],lum=l*(armour?1-.27*(1-sat((l-165)/86)):1);
   const v=sat((lum-18)/190)*2,k0=v<1?0:1,k1=k0+1;
   for(let q=0;q<3;q++){
    const base=ramp[k0][q]+(ramp[k1][q]-ramp[k0][q])*(v-k0);
    const shade=base*(.45+.55*sat(lum/27))+(255-base)*sat((lum-210)/46);
    const metal=shade*.93+d[k+q]*.07;
    const gold=[1.32,1.04,.66][q]*l;
    d[k+q]+=area*(metal+(gold-metal)*edge-d[k+q]);
   }
  }else if(armour){
   const neutral=sat((53-Math.abs(r-b))/21)*sat((Math.floor(j/width)/height-.15)*26);
   if(!neutral)continue;
   const warm=sat((r-b-22)/13)*sat((l-56)/44);
   const dark=1-.38*neutral*(1-sat((l-172)/77)),gold=neutral*warm;
   d[k]=r*dark+gold*29;d[k+1]=g*dark+gold*16;d[k+2]=b*dark-gold*12;
  }else if(target){
   const mix=sat((b-g-1)/8)*sat((r-g+3)/9);
   if(mix===0)continue;
   const p=l+Math.min(14,(r-g)*.23);
   const shine=id==='silk'?Math.max(0,l-70)*.24:0;
   for(let q=0;q<3;q++)d[k+q]+=mix*(Math.min(255,p*target[q]+shine)-d[k+q]);
  }
 }
}


return {finish};
})();
function hair(p,ref,color){
 CharacterIdentity.tintHairLayer(p,ref,CharacterIdentity.hairColors[colorIndex[color]])
}
return {hair,material:CharacterIdentity.material,clothSurface,prepare,cell,stats,clock,finish:CharacterArmed.finish,contact:(activity,dir,i)=>records.contact[activity+dir][i],shapes:records["folio/arms/data.json"].items};
})();

;
// Brasswake · Field art travel plates
// Gaits use the shipped W26 motion crops with native clocks, reflected phases
// and ground tracks. Equipment uses the same physical objects as the attacks.
const Gait=(()=>{
'use strict';
const {add,dot,normal,cross,mul,unit}=Kite;
const {sin,cos,PI,max,min,hypot,atan2,ceil,floor}=Math,rad=PI/180;
const bearing=['N','NE','E','SE','S','SW','W','NW'];
const free=id=>!id||id==='none',board=id=>id?.startsWith('shield-'),orb=id=>id==='off-orb',book=id=>id==='off-book';
const tall=id=>['w7','w8','w9','w10','w11','w12','halberd','taming-crook','farm-hoe','rod'].includes(id);
const bow=id=>id==='w25'||id==='w26';
const contactZ=.947,angle=28,ca=cos(angle*rad);
const joins={
 walk:[[121,119,120,121,123,123,119,118,122,128,127,123],[133,131,132,133,132,132,131,130,132,137,139,136]],
 run:[[131,124,121,119,118,121,128,132,125,120,118,117,119,126],[141,136,132,129,128,132,139,142,137,132,131,130,131,137]]
};
const scratch=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function valid(look,activity,d){
 if(!['walk','run'].includes(activity)||!Number.isInteger(d)||d<0||d>=8)throw Error('Unknown gait or direction');
 const options=Cabinet.options(look.sex);
 for(const [k,values] of Object.entries(options))if(!values.includes(look[k]))throw Error('Unknown gait '+k);
 const {item,off}=look;
 if(!free(item)&&!Object.hasOwn(GaitEngine.shapes,item))throw Error('Unregistered gait equipment');
 if(!free(off)&&(!Cabinet.secondary.includes(off)||GaitEngine.shapes[item]?.side==='L'))throw Error('Invalid secondary')
}
function schedule(activity){
 const run=activity==='run',base=GaitEngine.clock(activity);
 const phases=run?['Drive','Push','Push','Toe off','Flight','Land','Drive','Drive','Push','Push','Toe off','Flight','Land','Drive']:
  ['Transfer','Support','Pass','Step','Transfer','Support','Support','Pass','Reach','Step','Transfer','Support'];
 return {...base,phases,markers:[],impact:null,release:null}
}
// The two source bodies have different foot widths. Start from W10's
// projected heel / ball / toe track. As in CharacterField, register it
// to the nearest surviving painted sole, and retain the true elevation
// even when one leg occludes the other. West exchanges foot labels.
function stance(raw,d,activity,point,root,across,r){
 const {canvas,ox,oy,feet}=raw,w=canvas.width,h=canvas.height;
 const rgba=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
 raw.bounds=occupied(rgba,w,h);
 // W10 provides the same heel, ball and toe from S/N/E. Solve the
 // knee and ankle guide used by the moving robe, in source orientation.
 const contact=dir=>GaitEngine.contact(activity,dir,raw.phase),S=contact('S'),N=contact('N'),E=contact('E');
 return feet.map(([x,y,height],k)=>{
  const n=d>4?1-k:k;
  const [heel,ball]=E[k].map(([x],j)=>mul([(112-S[k][j][0])*(d>4?-1:1),
   (438-S[k][j][1]-N[k][j][1])/Math.sqrt(3),x-112],contactZ));
  const raise=unit([0,ball[2]-heel[2],heel[1]-ball[1]]);
  const ank=add(add(heel,raise,8*r),unit(add(ball,heel,-1)),6*r);
  const hip=add(root,across,(n?-10:10)*r),line=add(ank,hip,-1);
  const bend=normal(unit(line),[n?-.1:.1,.15,1]);
  const knee=add(add(hip,line,.506),bend,Math.sqrt(max(4,(44*r)**2-dot(line,line)*.25)));
  const tx=x+ox,ty=y+oy;
  let px=tx,py=ty,best=Infinity;
  for(const radius of [7,14,max(w,h)]){
   for(let u=max(0,floor(tx)-radius);u<=min(w-1,ceil(tx)+radius);u++){
    for(let v=min(h-1,ceil(ty)+radius);v>=max(0,floor(ty)-radius);v--){
     if(rgba[(v*w+u)*4+3]<190)continue;
     const score=Math.abs(u+.5-tx)+1.35*Math.abs(v+.5-ty);
     if(score<best){best=score;px=u+.5;py=v+.5}
     break
    }
   }
   if(Number.isFinite(best))break
  }
  const foot=[(px-ox)*contactZ,(py-oy)*contactZ];
  return {foot,n,knee:point(knee),ankle:point(ank),hip:point(hip),lift:height*106.5*cos(PI/6)*contactZ,measured:best}
 })
}
const reservesHand=id=>!!FolioData.items[id]?.stow||id==='farm-hoe'||id==='rod';
function frame(panel,sample,i){
 const {d,n,look,activity,drawn}=panel,run=activity==='run',woman=look.sex==='w',r=BladeRig.sexRatio(look.sex);
 const {point}=BladeRig.camera(d,angle),phase=i*2*PI/n;
 const swing=sin(phase-.06),bob=cos(2*phase),side=cos(phase);
 const q=contactZ,back=run?-5.2:-.25;
 const y=joins[activity][+woman][sample.phase];
 const belt=[(run?2.45:3.05)*side,(219-y)*q/ca,back];
 // Brace the sling along the natural guard lead. The attack raises a
 // left shoulder for pole and ranged gear, a right shoulder for heavy
 // blades. Damping the turn keeps a side-on board from flipping faces.
 const braced=reservesHand(look.item);
 const lead=['w2','w4','w6'].includes(look.item)?-18:24;
 const chest=braced?lead-(run?4:2.4)*swing:(drawn?5:0)-(drawn?(run?8:4):(run?15:8))*swing;
 const hips=(run?10:8)*swing;
 const turn=chest*rad,lean=(run?13.25+1.5*bob:3+.6*bob)*rad;
 const up=unit([(run?.045:.03)*side,cos(lean),sin(lean)]);
 const across=normal(up,[cos(turn),0,-sin(turn)]),into=cross(across,up);
 const neck=add(belt,up,(woman?47.5:48)*r);
 const head=add(add(neck,up,12*r),[0,0,1],(run?4:2)*r);
 const mid=add(neck,up,-7*r);
 const width=woman?15.2:17.2;
 const root=add(belt,up,-12*r);
 const anchor=add(neck,up,-7*r);
 const shoulder=k=>add(anchor,across,k*width);
 const f={belt,chest,hips,mid,head,root,r:{shoulder:shoulder(1)},l:{shoulder:shoulder(-1)}};
 const hipLine=braced?normal(up,[cos(hips*rad),0,-sin(hips*rad)]):across;
 const legs=sample.rack?[]:stance(sample,d,activity,point,root,hipLine,r);
 const palms=drawn?null:sample.hands?.map(v=>v?[(v[0]-sample.ox)*q,(v[1]-sample.oy)*q]:null);
 return {f,i,d,palms,point,r,phase,swing,bob,side,braced,up,across,into,head:point(head),neck:point(neck),belt:point(belt),hip:point(root),legs,
  tilt:run?4.6+bob*.6:1.8,a:(d-2)*45,flight:sample.flight,run}
}
function backRig(look,p){
 const {f,point,r,up,across,into}=p;
 const objects=[],id=look.item,shield=board(look.off)?look.off:board(id)?id:null;
 const slim=look.sex==='w',heavy=['plate','knight','scale','chain'].includes(look.suit);
 const back=mul(into,-1),waist=add(f.belt,back,(slim?9.5:13)+(heavy?1:0));
 if(shield){
  const key=shield,h=Kite.types[key][0],grip=Kite.types[key][2];
  // The tower's extra length hangs below the belt. Raising its crest
  // above the shoulders hides the back of the head in a northward stride.
  const tower=shield==='shield-tower';
  const mount=add(add(waist,back,(tower?13:10)+(p.braced?1.4:0)),up,(tower?5:18)*r+(.5-grip)*h);
  const b={N:back,U:across,V:mul(up,-1)};
  const kite=Kite.project(key,mount,b,point,{stow:true});
  objects.push({kite,center:point(mount)})
 }
 if(!free(id)&&!board(id)&&!book(id)&&!orb(id)){
  const pole=tall(id),arc=bow(id),bolt=id==='w27',head=['w3','w4','w5','w6'].includes(id);
  const {front,back:tail}=Armory.metrics(id),len=front+tail,short=len<55;
  const rise=pole||arc||head||bolt;
  const angle=(short?64:pole?32:arc?39:head?42:45)*rad;
  // Let the sling hang from the shoulder, with less pitch and yaw
  // than the torso. The hilt should clear the temple on the drive.
  const drift=p.run?.11:.035;
  const yaw=p.braced?f.chest*rad:0;
  const along=unit([sin(angle)*cos(yaw),cos(angle),drift-.026*p.swing-sin(angle)*sin(yaw)]);
  const axis=mul(along,rise?1:-1),edge=arc?normal(axis,across):bolt?into:normal(axis,across);
  const base=add(add(waist,back,5.8),up,(short?2:pole?36:arc?29:bolt?26:41)*r);
  const center=add(base,across,(short?21:11)*r);
  const origin=add(center,axis,(tail-front)*.5);
  const tool={key:id,origin,axis,edge,stowed:true,gone:arc||bolt};
  objects.push({tool,center:point(center)})
 }
 const extra=[id,look.off].find(k=>book(k)||orb(k));
 if(extra){
  const origin=add(add(waist,across,-24*r),up,2);
  const tool={key:extra,passive:true,stowed:true,origin,axis:up,edge:into};
  objects.push({tool,center:point(origin)})
 }
 return objects
}

// In a sustained advance the long or heavy tools ride in two hands
// whenever the support hand is free. Register both palms to the same
// rigid model, including the rearward grips on the two-handed hafts.
function carry(item,p){
 const {f,r,run,swing,bob,side}=p,sign=run?1:.65;
 const {support}=Armory.metrics(item);
 if(!support||book(item)||item==='rod')return null;
 const heavy=support<0,bolt=item==='w27';
 const wave=swing*sign,step=bob*sign,roll=side*sign;
 // Carry long shafts above the lead knee with the forward hand
 // close to center. Their projected line clears the face even at SW.
 const axis=unit(bolt?[-.42+.05*wave,.13+.06*step,.92]:
   heavy?[.44+.06*wave,.79+.045*step,.49-.06*wave]:
   [-.43-.04*wave,.88+.045*step,.22+.047*wave]);
 const level=f.mid;
 const offset=bolt?[10+1.8*roll,-17+.8*step,16+2*wave]:
   heavy?[12+1.65*roll,-10+1.8*step,40+3*wave]:
   [18+1.15*roll,-35+1.1*step,36+2.4*wave];
 const origin=add(level,offset,r);
 const edge=normal(axis,bolt?[0,1,0]:[0,0,1]);
 const tool={key:item,origin,axis,edge,gone:bolt};
 return {tool,r:origin,l:add(origin,axis,support),grasp:bolt?edge:axis}
}
function solve(arm,fist,grasp,r,sign){
 const v=add(fist,arm.shoulder,-1),n=unit(v),L=hypot(...v);
 const a=31*r,b=30.5*r;
 if(L>=a+b-.45||L<8)throw Error('Guard out of reach');
 const c=(a*a-b*b+L*L)/(2*L),h=Math.sqrt(a*a-c*c);
 const desired=normal(n,[.56*sign,-1,-.34]);
 const lateral=normal(n,grasp),around=cross(n,lateral);
 const c0=(L-c)*dot(n,grasp)/(h*dot(lateral,grasp));
 const weight=min(.8,max(-.8,c0))*.43+dot(desired,lateral)*.57;
 // Keep the outward branch through the turn. The dot product with
 // the ideal direction can pass through zero on consecutive steps.
 const amount=-sign*Math.sqrt(max(0,1-weight*weight));
 const bend=add(mul(lateral,weight),around,amount);
 arm.elbow=add(add(arm.shoulder,n,c),bend,h);
 arm.fist=fist
}
function guard(look,p){
 const {f,point,run,swing,bob,side,phase,r}=p;
 const active=look.item,mainHand=bow(active)||book(active)||orb(active)||board(active)?'l':'r';
 const objects=[],hands={};
 // Match the attack route. A bow needs an empty drawing hand and
 // a two-hand weapon keeps both grips, even during a running stride.
 // Utility tools with two attack grips use the same carry rule.
 const stow=!free(look.off)&&reservesHand(active);
 const off=stow?'none':look.off;
 const together=free(off)&&mainHand==='r'?carry(active,p):null;
 if(stow)objects.push(...backRig({...look,item:'none'},p));
 for(const k of ['r','l']){
  const arm=f[k],shoulder=arm.shoulder,right=k==='r',sign=right?1:-1;
  const id=together||k===mainHand?active:off,drive=swing*sign;
  const held=!free(id),shield=board(id),tallGrip=tall(id),shoot=bow(id),offer=orb(id)||book(id);
  const stride=run?1:.65;
  let upper,fore,object=null,grasp=null;
  if(together){
   grasp=together.grasp;
   solve(arm,together[k],grasp,r,sign);
   if(right)object={tool:together.tool,center:point(arm.fist),hand:k,support:'l'}
  }else if(shield){
   const extra=id==='shield-tower'?5:0;
   const yaw=sign*(25+extra+(run?4.3:2)*drive);
   const tilt=-21+(run?2:1.3)*bob;
   const roll=-sign*(32-extra+4*drive);
   // Resolve this board as an orthonormal frame. Its long direction
   // doubles as the forearm axis and must not stretch at high tilts.
   const a=yaw*rad,b=tilt*rad,c=roll*rad;
   const N=[sin(a)*cos(b),sin(b),cos(a)*cos(b)],lateral=[-cos(a),0,sin(a)];
   const V=add(mul(cross(N,lateral),cos(c)),lateral,sin(c));
   const basis={N,V,U:cross(V,N)};
   upper=unit([sign*(12+extra),-29+drive*1.7*stride,13+drive*3.5*stride]);
   fore=mul(basis.V,-1);
   arm.elbow=add(shoulder,upper,31*r);
   arm.fist=add(arm.elbow,fore,30.5*r);
   const center=add(arm.fist,basis.N,Kite.types[id][3]);
   const kite=Kite.project(id,center,basis,point,{stow:false,elbow:arm.elbow,d:p.d,i:p.i});
   object={kite,center:point(center),hand:k};
   grasp=kite.U
  }else{
   const guard=id==='w27';
   const unladen=run?(stow?13+drive*30:6+drive*41):(stow?8+drive*14:2+drive*24);
   const angle=held?run?13+drive*(tallGrip?7:11):12+drive*8:unladen;
   const low=held?(offer?3:guard?7:shoot?10:tallGrip?8:5)+(run?5:4)*drive:
     run?5+drive*26:-40+drive*30;
   upper=unit([sign*(held?(tallGrip?.41:shoot?.74:.29):.18),-cos(angle*rad),sin(angle*rad)]);
   fore=unit([-sign*(held?(tallGrip||shoot?-.08:.061):.28),sin(low*rad),cos(low*rad)]);
   arm.elbow=add(shoulder,upper,31*r);arm.fist=add(arm.elbow,fore,30.5*r);
   if(held){
    const rise=tallGrip?18:shoot?9:guard?77:['w2','w4','w6'].includes(id)?27:32;
    const theta=(rise+drive*(guard?3:shoot?4:tallGrip?4:6)*stride+side*2)*rad;
    const axis=offer?[0,1,0]:unit([sign*(guard?.09:shoot?.17:tallGrip?.016:.25),cos(theta),sin(theta)]);
    // Roll the bow outward so its string passes beside the forearm.
    const edge=normal(axis,offer?[0,0,1]:guard?[0,1,0]:shoot?[2,0,1]:[0,0,1]);
    const origin=arm.fist;
    const tool={key:id,origin,axis,edge,passive:offer,gone:guard||shoot,flex:0};
    grasp=orb(id)?null:axis;
    object={tool,center:point(origin),hand:k}
   }
  }
  const armPoints=[shoulder,arm.elbow,arm.fist].map(point);
  const aim=grasp&&point(grasp);
  hands[k]={key:id,arm:armPoints,object,sign:sign*(p.d>4?-1:1),held:held&&!orb(id),side:k,
   turn:aim?atan2(aim[1],aim[0])+PI/2:null,gesture:orb(id)?'receive':'loose'};
  if(object)objects.push(object);
  p[right?'right':'left']=armPoints
 }
 p.hands=hands;
 return objects
}
function shade(g,p){
 const fill=(x,y,w,h,a)=>{
  g.save();g.translate(x,y);g.scale(w,h);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,'rgba(43,31,19,'+a+')');grad.addColorStop(1,'rgba(43,31,19,0)');
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
 };
 const [a,b]=p.legs.map(l=>l.foot);
 fill((a[0]+b[0])*.5,2,44+Math.abs(a[0]-b[0])*.45,13,p.flight?.12:.205);
 if(!p.flight)for(const {foot,lift} of p.legs){
  if(lift<6)fill(foot[0],foot[1]+lift+.5,16+lift,5.1+.12*lift,.44*(1-lift/6)**1.8)
 }
}
// Worn swords rest in leather rather than displaying a bare edge
// beside the runner's boot. The fitted sleeve follows the blade's axis
// and, for the cutlass and falchion, its original curved centerline.
const sheaths={
 w0:[8.3,4.7],w1:[10.1,3.35],arming:[10.1,2.97],w2:[11.9,4.32],
 rapier:[10.6,2.03],w14:[7.3,2.18],w16:[2.2,3.06],
 w15:[7.8,4,8.4],falchion:[7.8,3.51,4.7]
};
function scabbard(g,p,tool){
 const {origin,axis,edge,key}=tool;
 const [start,radius,bend]=sheaths[key],{front}=Armory.metrics(key);
 const center=t=>{
  const u=start+(front-start)*t,arc=bend?-bend*t*t+.72*sin(t*PI):0;
  return p.point(add(add(origin,axis,u),edge,arc))
 };
 const side=(t,width)=>{
  const a=center(t-.05),b=center(t+.05),q=center(t);
  const n=width/max(.01,hypot(b[0]-a[0],b[1]-a[1]));
  return [q[0]+n*(a[1]-b[1]),q[1]+n*(b[0]-a[0])]
 };
 const width=t=>radius*(bend||key==='w16'?1-.47*t**5:1-.08*t-.41*t**3);
 const section=(a,b,from,to,ink)=>{
  g.beginPath();
  for(let j=0;j<=16;j++){
   const t=a+(b-a)*j/16;
   g.lineTo(...side(t,width(t)*from))
  }
  for(let j=16;j>=0;j--){
   const t=a+(b-a)*j/16;
   g.lineTo(...side(t,width(t)*to))
  }
  g.closePath();g.fillStyle=ink;g.fill()
 };
 const cap=Math.min(.2,2.9/(front-start));
 g.save();
 section(0,1.017,-1.15,1.15,'#392521');
 section(.005,1,-.93,.58,'#71452b');
 section(.01,.99,-.73,-.43,'#9d6e40');
 section(.01,.98,.3,.54,'#4f2c22');
 for(const [a,b] of [[0,cap],[1-cap,1.02]]){
  section(a,b,-1.14,1.14,'#6c4824');
  section(a,b,-.94,.61,'#ba8749');
  section(a,b,-.72,-.33,'#e6cd87')
 }
 g.restore()
}
function straps(g,p,pieces=p.objects){
 // A short shoulder baldric secures the shared mount. Attach it to
 // the back, below the metal and the scabbard in the rear bearings.
 const {point,f,up,across,into,r}=p;
 const seam=(u,v,w)=>point(add(add(add(f.belt,up,v*r),across,u*r),into,-w*r));
 const paths=[];
 for(const {tool,kite} of pieces){
  if(kite)paths.push([seam(-13,39,6),point(kite.center),seam(10,10,6)]);
  if(tool){
   const a=tool.passive?-1:1;
   const attach=tool.passive?tool.origin:add(tool.origin,tool.axis,(Armory.metrics(tool.key).front-Armory.metrics(tool.key).back)*.5);
   const hip=tool.passive||FolioData.items[tool.key].cm<55;
   paths.push([seam(a*12,hip?7:39,6),point(attach),seam(-a*9,2,6)])
  }
 }
 g.save();g.lineCap='round';g.lineJoin='round';
 for(const path of paths){
  g.beginPath();for(const [x,y] of path)g.lineTo(x,y);
  for(const [width,color] of [[4.7,'#35251d'],[3.6,'#785135'],[1.15,'#aa7b4d']]){
   g.lineWidth=width;g.strokeStyle=color;g.stroke()
  }
 }
 g.restore()
}
function part(g,look,p,obj){
 if(obj.kite)Kite.draw(g,obj.kite,false);
 if(obj.tool){
  if(obj.tool.key==='rod'&&!obj.tool.flex){
   // The stowed line is taut. Carry the thread through the small metal
   // guides even when the original tube falls between atlas samples.
   const {grip,axis,edge}=Armory.inspect(look,obj.tool);
   const {front}=Armory.metrics('rod');
   const line=(a,b)=>p.point(add(add(grip,axis,a),edge,b));
   const start=line(8.4,3.94);
   g.save();g.lineCap='round';g.lineWidth=.29;g.strokeStyle='rgba(189,167,127,.79)';
   g.beginPath();g.moveTo(start[0],start[1]);
   for(const t of [.12,.32,.5,.66,.8,.91,1]){
    const q=line(front*t,1.9+.93*(1-t)**1.45-.85*t);
    g.lineTo(q[0],q[1])
   }
   g.stroke();g.restore()
  }
  if(obj.tool.key==='rapier'&&!obj.tool.stowed){
   // The needle point falls below one sample at some bearings. A fine
   // steel core keeps the outermost mesh tip in the transparent atlas.
   const {axis,tip}=Armory.inspect(look,obj.tool);
   const a=p.point(add(tip,axis,-23)),b=p.point(tip);
   g.save();g.lineWidth=.48;g.strokeStyle=look.material==='Gilded'?'#c0a36d':'#a2a3a0';
   g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.restore()
  }
  Armory.draw(g,look,obj.tool,p.point);
  if(obj.tool.stowed&&sheaths[obj.tool.key])scabbard(g,p,obj.tool)
 }
}
function gaitPaint(g,raw){
 const {canvas,ox,oy}=raw,k=contactZ;
 g.drawImage(canvas,-ox*k,-oy*k,canvas.width*k,canvas.height*k)
}
function loose(g,look,p,raw){
 const far=p.d>=2&&p.d<=6;
 const rank=a=>a.kite?2:a.tool.passive?0:1;
 const pieces=p.objects.slice().sort((a,b)=>(far?-1:1)*(rank(a)-rank(b)));
 if(!far)gaitPaint(g,raw);
 if(pieces.length)straps(g,p);
 for(const obj of pieces)part(g,look,p,obj);
 if(far)gaitPaint(g,raw)
}
// W26 flexes the unloaded arm below the belt during an ordinary walk.
// Each (x at belt, x on fist, drop) traces a hand relative to the W26
// belt at that phase. Hide that sleeve before articulating a new guard.
const walkMarks=[
 [[-31,-32,19,26,26,10],[-25,-31,30],[-23,-29,39],[-29,-35,47],[-28,-31,43,24,25,10],[-33,-34,28,22,28,16],
  [-30,-29,11,24,31,30],[22,31,37],[23,28,39],[24,30,35],[24,27,30,-32,-26,13],[27,33,21,-31,-25,11]],
 [[23,31,23,-22,-25,11],[25,36,13,-29,-32,13],[-32,-36,19],[-31,-38,22],[-31,-36,22,30,36,12],
  [-25,-29,12,20,28,27],[15,20,35],[8,10,43],[2,1,38],[-1,-5,33],[4,2,38],[14,18,31]],
 [[4,16,34],[10,30,25],[16,40,25,-20,-24,10],[14,39,25,-22,-27,12],[8,29,30,-21,-23,10],[7,18,36],
  [-2,2,41],[-13,-12,36],[-17,-24,36],[-17,-23,35],[-13,-13,36],[0,4,41]],
 [[-14,-8,37,27,28,10],[-12,5,36],[-11,12,34],[-8,17,38],[-13,7,39],[-22,-17,37,26,33,15],
  [-25,-29,35,31,40,18],[-25,-29,35,34,42,18],[-29,-36,24,30,40,13],[-30,-36,24,30,42,13],[-29,-34,31,31,39,17],[-26,-30,35,29,32,17]],
 [[-26,-28,29,31,30,28],[-24,-24,37,28,31,20],[-26,-21,41,30,31,12],[-22,-16,42,29,34,17],[-22,-16,40,29,32,21],[-23,-22,37,28,32,23],
  [-28,-29,25,27,17,33],[-30,-28,18,24,12,29],[-30,-31,14,23,11,26],[-31,-31,13,24,12,25],[-29,-31,16,26,18,33],[-30,-33,20,28,25,35]]
];

// Continue the two painted thighs behind the narrow hand cut. Keep the
// silhouette and color from a clean cross section of that same moving
// garment. Horizontal spans are sorted in the source bearing.
function continueWalk(pic,w,cx,face,i,sign,woman,course){
 const raw=pic.data,cut=face===0?50:face===1&&i===7&&!woman?47:face===2&&i===11&&!woman?46:43;
 const source=new Uint8ClampedArray(raw);
 const loc=(u,j)=>4*(j*w+cx+sign*u);
 const spans=[];
 const present=x=>source[loc(x,cut)+3]>98;
 for(let x=-63;x<=63;x++){
  if(!present(x))continue;
  let l=x;while(x<=63&&present(x+1))x++;
  if(x-l>=(face===0||face===4?4:7))spans.push([l,x]);
 }
 if(!spans.length)return;
 while(spans.length>2)spans.splice(spans.indexOf(spans.reduce((a,b)=>a[1]-a[0]<b[1]-b[0]?a:b)),1);
 // In profile the trailing heel can already be level with the crossing.
 if(face===2&&i>8&&woman)spans[0][0]=max(spans[0][0],[-33,-25,-19][i-9]);
 if(face===2&&i===11&&!woman)spans[0][0]=max(spans[0][0],-20);
 if(face===1&&woman&&i===7&&spans.length===2)spans[1][1]=min(spans[1][1],32);
 const pelvis=woman?8:10;
 const H=woman?9:10;
 const aim=spans.map(([l,r],index)=>{
  const wing=spans.length>1?index?1:-1:0;
  const near=face===2?0:face%2?5:pelvis;
  const a=near*wing;
  const width=wing?H:min((r-l)*.5,face===2?12:17);
  return {l,r,a,width}
 });
 const onArm=(x,y)=>{
  for(let j=0;j<course.length;j+=3){
   const k=woman?.92:1,limit=course[j+2]*k+4;
   if(y<=limit&&Math.abs(x-k*(course[j]+(course[j+1]-course[j])*y/limit))<11.7)return true
  }
  return false
 };
 for(let j=0;j<cut;j++){
  const a=max(0,min(1,(j-10)/(cut-10)));
  const segments=aim.map(({a:x,l,r,width})=>[x-width+(l-x+width)*a,x+width+(r-x-width)*a,l,r]);
  for(let u=-72;u<=72;u++){
   const k=loc(u,j);
   if(j<9){raw[k+3]=0;continue}
   const exact=segments.find(([l,r])=>u>=l-.5&&u<=r+.5);
   const ok=!onArm(u,j);
   if(face===2&&u<-(i===11?10:i===10?21:32)&&j>=(woman?21:27)&&i>=9)continue;
   if(ok&&source[k+3]>25&&segments.some(([l,r])=>u>=l-3&&u<=r+3))continue;
   raw[k+3]=0;
   if(!exact)continue;
   const [l,r,A,B]=exact;
   const t=max(0,min(1,(u-l)/(r-l)));
   const col=Math.round(A+(B-A)*t);
   const height=cut+floor((cut-j)/5);
   let m=loc(col,height);
   if(source[m+3]<100)m=loc(col,cut);
   const factor=1-(1-a)*.19;
   for(let z=0;z<3;z++)raw[k+z]=source[m+z]*factor;
   raw[k+3]=source[m+3]*min(1,u-l+1,r-u+1)
  }
 }
}
// Robes have a continuous moving hem. Keep it on both boots and
// bridge the short belt overlap with a strip of that very garment taken
// below the relaxed hand. Continue the folds into the buckle.
function clothJoin(pic,w,cx,face,i,sign,woman,run){
 const cut=run?(face===4?(woman?35:38):face===0?21:face===3?(woman&&(i===7||i===8)?34:27):18):(woman?46:51);
 const raw=pic.data,source=new Uint8ClampedArray(raw);
 const loc=(x,j)=>4*(j*w+cx+sign*x);
 const edge=(d,y)=>{
  for(let x=72;x>=0;x--)if(source[loc(x*d,y)+3]>96)return x*d;
  return 0
 };
 let A=edge(-1,cut),B=edge(1,cut);
 const radius=woman?14:16;
 // A raised ankle may project next to the hem in oblique views.
 for(let x=-2;x>A;x--)if(source[loc(x,cut)+3]<50&&x<-10){A=x+1;break}
 for(let x=2;x<B;x++)if(source[loc(x,cut)+3]<50&&x>10){B=x-1;break}
 const marks=run?[]:walkMarks[face][i],scale=woman?.9:1;
 for(let y=0;y<cut;y++){
  const t=max(0,(y-3)/(cut-3)),v=t*(.94+.06*t),weight=t**.92;
  const a=-radius*(1-v)+A*v,b=radius*(1-v)+B*v;
  for(let x=-78;x<=78;x++){
   const k=loc(x,y);
   let cover=run?y<(face===4?32:face===0?13:face===3?(woman&&(i===7||i===8)?33:21):12):y<9;
   if(!cover&&!run)for(let j=0;j<marks.length;j+=3){
    const u=marks[j]*scale,h=marks[j+2]*scale+8;
    if(y<h&&Math.abs(x-u-(marks[j+1]*scale-u)*y/h)<16){cover=true;break}
   }
   if(!cover&&source[k+3]>80&&x>=a&&x<=b)continue;
   raw[k+3]=0;
   if(y<3||x<a-.5||x>b+.5)continue;
   const fraction=(x-a)/max(1,b-a);
   let u=Math.round(A+(B-A)*fraction);
   const hem=!run&&face===1&&i>=6&&i<=11;
   const row=hem?min(cut,Math.round(cut*.79+y*.21)):cut+floor((cut-y)*.24);
   let m=loc(u,row);
   if(source[m+3]<190||u<=A+4||u>=B-4)m=loc(u,cut);
   // At the end of a long stride the cuff passes over the gold hem.
   // Continue the pleats above it, without pulling a second band of
   // trim up to the back of the belt.
   if(hem&&y<cut-4&&source[m]-source[m+2]>12){
    for(let step=1;step<20;step++){
     const pos=loc(u+(u<0?step:-step),row);
     if(source[pos+3]>160&&source[pos]-source[pos+2]<9){m=pos;break}
    }
   }
   const shade=.76+.24*weight;
   for(let z=0;z<3;z++)raw[k+z]=source[m+z]*shade;
   raw[k+3]=source[m+3]*min(1,x-a+1,b-x+1)
  }
 }
}
function root(g,p,raw,look){
 const {canvas,ox,oy,phase:i}=raw,q=contactZ;
 const [cx,cy]=[Math.round(ox+p.belt[0]/q),Math.round(oy+p.belt[1]/q)];
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const w=canvas.width,h=canvas.height;
 const {d,run}=p,face=min(d,8-d),woman=look.sex==='w',sign=d>4?-1:1;
 ctx.clearRect(0,0,w,cy);
 const pic=ctx.getImageData(0,cy,w,70),pixels=pic.data;
 if(['robe','hood','death'].includes(look.suit))clothJoin(pic,w,cx,face,i,sign,woman,run);
 else if(!run)continueWalk(pic,w,cx,face,i,sign,woman,walkMarks[face][i]);
 else{
  for(let x=0;x<w;x++){
   const u=(x-cx)*sign;
   // In the elevated camera a high knee can meet the wrist. Underlap
   // the side of the belt with a curved cap of the same leg.
   const neg=u<0,abs=Math.abs(u);
   let y=8,cap=0;
   if(face===0)y=abs>23?25:13;
   if(face===1){
    y=neg?10:i>=7&&i<=9?11:1;
    if(!neg){
     // Lift the silhouette gradually from the waist to the outer
     // guard. A raised knee takes over beneath the front plate.
     const outside=max(0,u-(woman?9:11));
     const arc=.51*outside+.019*outside*outside;
     const knee=i===7||i===8||i===9;
     const roof=min(arc,knee?5+.24*outside:i===10||i===11?8+.3*outside:9+.26*outside);
     y=max(y,ceil(roof));
     if(knee)cap=max(0,y-max(1,roof));
     if(i>=1&&i<=4&&u>10){
      const crown=.31*outside+.044*max(0,u-(woman?20:23))**2;
      cap=max(0,y-crown)*(i===1?.58:1)
     }
    }
   }
   if(face===2){
    y=neg&&u<-20?2:u>19&&i<=5?0:(i>=7&&i<=9||i===13?14:7);
    if(i===3&&u>18)y=7;
    if(i===4&&u>17)y=10;
    if(i===5&&u>19)y=12;
    if(neg&&u<-18&&i>=10&&i<=12)y=2;
    if(i>=7&&i<=9&&u>9)cap=max(0,11-.038*(u-18)**2)
   }
   if(face===3){
    y=i===0||i===6||i===7||i===8?22:15;
    if(u>30)y=max(y,23);
    if(u>13&&(i<3||i===6||i===7))cap=max(0,(i===1?12:10)-.018*(u-17)**2);
    if(i===0||i===6||i===7||i===8){
     cap=max(cap,8.3-.018*(u-8)**2);
     if(u<0&&['tunic','work','courier','embroidered'].includes(look.suit)){
      // Meet the lifted shirt under the forward fold of the hem.
      // Stop before the edge of the trailing ankle.
      const side=-u;
      if(side<=14)cap=max(cap,5-.22*max(0,side-8));
      else if(side<21&&i!==6){y=max(y,ceil(21+1.55*(side-14)));cap=0}
     }
    }
    if(u<-15){
     // At toe-off the heel folds back above the lower edge of the
     // tasset. Cut around its curve instead of trimming the boot.
     const heel=[38,38,38,29,17,17,10,38,38,38,29,18,8,8][i];
     const arc=min(woman?32:36,17+2.65*(-14-u));
     const extent=(woman?36:43)-(heel<=10?8:0);
     y=ceil(min(max(y,arc),heel+max(0,extent+u)*1.2));
     if(i===2)y=min(y,ceil(18+.45*(-u-15)));
     if(heel<=29){
      // Continue the bent thigh through the overlap with the old
      // backplate rather than leaving the calf cut square.
      const edge=woman?15:17;
      cap=max(0,y-(19+1.05*(-u-edge)));
      if(-u>edge+12&&heel<28)y=min(y,ceil(heel+max(0,extent+u)*.77));
      if(heel<=10&&u<-21)y=min(y,ceil(heel+max(0,extent+u)*.4));
     }
    }
   }
   if(face===4){
    y=abs>25?31:22;
    if(!neg&&(i===7||i===8)&&abs<26){y=31;cap=9}
   }
   if(face===2&&u<-15&&i!==0&&i!==6&&i<10)y=max(y,min(30,8+1.7*(-15-u)));
   if(face===1&&i!==0&&i!==6&&i!==13&&u<-16)y=max(y,min(25,9+1.5*(-16-u)));
   const from=ceil(y-cap),origin=(y*w+x)*4;
   for(let j=0;j<from;j++)pixels[(j*w+x)*4+3]=0;
   for(let j=from;j<y;j++){
    const k=(j*w+x)*4;
    let m=origin+w*4*floor((y-j)*.45);
    if(pixels[m+3]<100)m=origin;
    for(let z=0;z<3;z++)pixels[k+z]=pixels[m+z]*(1-.011*(y-j));
    pixels[k+3]=pixels[m+3]*min(1,j-from+.8)
   }
  }
 }
 // Suppress loose edge specks from the original swinging wrist. An
 // alpha-connected hip, knee or raised foot retains its complete rim.
 const mark=new Uint8Array(w*pic.height),queue=new Int32Array(w*pic.height);
 for(let start=0;start<w*pic.height;start++){
  if(mark[start]||pixels[start*4+3]<12)continue;
  let used=1;
  queue[0]=start;mark[start]=1;
  for(let k=0;k<used;k++){
   const index=queue[k];
   for(const n of [index-w,index+w,index-1,index+1]){
    if(!mark[n]&&pixels[n*4+3]>=12){mark[n]=1;queue[used++]=n}
   }
  }
  if(used<78)for(let j=0;j<used;j++)pixels[4*queue[j]+3]=0
 }
 ctx.putImageData(pic,0,cy);
 gaitPaint(g,raw)
}
function movingLegs(p){
 const box=[-109,p.belt[1]-2,109,57],lines=[];
 for(const leg of p.legs){
  const {hip,knee,ankle,foot}=leg;
  for(const [a,b] of [[hip,knee],[knee,ankle],[ankle,[foot[0],foot[1],ankle[2]]]]){
   const x=b[0]-a[0],y=b[1]-a[1];
   lines.push({a,x,y,n:1/max(.001,x*x+y*y),dz:b[2]-a[2]})
  }
 }
 const z=(x,y)=>{
  let best=Infinity,h=0;
  for(const q of lines){
   const dx=x-q.a[0],dy=y-q.a[1],t=min(1,max(0,q.n*(dx*q.x+dy*q.y)));
   const dist=(dx-q.x*t)**2+(dy-q.y*t)**2;
   if(dist<best){best=dist;h=q.a[2]+q.dz*t}
  }
  return h+7.4
 };
 return {box,z}
}
function boundsFor(p,raw,look,armed){
 const [l,t,r,b]=raw.bounds,q=contactZ;
 let bounds=[(l-raw.ox)*q,(t-raw.oy)*q,(r-raw.ox)*q,(b-raw.oy)*q];
 if(look.cloak)bounds=Compass.merge(bounds,[-112*q,-219*q,112*q,53*q]);
 if(armed){
  const [x,y]=p.head;
  bounds=Compass.merge(bounds,[min(-50,x-40),y-48,max(50,x+40),bounds[3]]);
  for(const arm of [p.right,p.left])for(const [x,y] of arm)
   bounds=Compass.merge(bounds,[x-19,y-19,x+19,y+19])
 }
 for(const item of p.objects){
  if(item.kite)p.kite=item.kite;
  if(item.tool)p[item.tool.passive?'passive':'tool']=item.tool;
  const b=item.kite?Kite.bounds(item.kite):Armory.bounds(look,item.tool,p.point);
  bounds=Compass.merge(bounds,b)
 }
 return bounds
}
function ready(g,look,p,raw,bounds,sheets){
 Interleave.compose(g,look,p,{detail:false,line:false},{bounds,parts:ctx=>guardParts(ctx,look,p,raw,sheets)})
}
function guardParts(g,look,p,raw,sheets){
 // Keep one consistent painted facing. The projected shoulder chain
 // still rotates on each step, but the light and buckle stay continuous.
 const suit=Wardrobe.make(g,look,{...p,f:{...p.f,chest:1,hips:1}},sheets);
 function torso(){
  if(!['hood','robe','death'].includes(look.suit))return suit.torso();
  g.save();g.beginPath();g.rect(-145,-220,290,220+p.belt[1]+6.5);g.clip();suit.torso();g.restore()
 }
 const entries=[];
 const layer=(z,name,fn,skin)=>entries.push({z,name,fn,skin});
 const depth=q=>q[2]-(p.belt[2]+(p.neck[2]-p.belt[2])*min(1,max(0,(q[1]-p.belt[1])/(p.neck[1]-p.belt[1]))));
 layer(-.5,'lower',()=>root(g,p,raw,look),movingLegs(p));layer(0,'trunk',torso);
 const [x,y,z]=p.head;
 layer(max(4,depth(p.head)+5),'portrait',suit.head,{box:[x-46,y-53,x+46,y+62],z:()=>z+12});
 if(look.cloak){
   const cloth=Drape.gait(look,p,raw),near=p.d===0||p.d===1||p.d===7;
   layer(near?.6:-2,'cloak',()=>gaitPaint(g,cloth),{box:[-118,-220,118,54],z:()=>p.belt[2]+(near?5:-30)})
  }
  const rack=p.objects.filter(o=>o.kite?.stow||o.tool?.stowed);
 if(rack.length){
  const near=p.d<=1||p.d>=7,place=near?90:-90;
  layer(place,'harness',()=>straps(g,p,rack),{box:[-90,p.belt[1]-80,90,p.belt[1]+43],z:()=>-1e3});
  for(const obj of rack)layer(place+1,obj.kite?'board':'other',()=>part(g,look,p,obj));
 }
 for(const info of Object.values(p.hands)){
  const {arm,object,sign,side}=info;
  const a=depth(arm[0]),b=depth(arm[1]),t=depth(arm[2]);
  const u=a*.66+b*.34,v=b*.56+t*.44;
  const wrist=t>0&&v>0?max(t,v+.05):t;
  const suffix=side.toUpperCase();
  layer(u,'upper'+suffix,()=>{
   if((p.d===2||p.d===6)&&u<0){
    // Keep the far shoulder below the collar in profile. A padded cap
    // rising behind a shaved ear otherwise reads as a second head.
    const plate=['plate','knight','sunburst','gothic','milanese'].includes(look.suit);
    const side=p.d===2?1:-1,crown=plate?4:10;
    g.save();g.beginPath();
    g.moveTo(x-80*side,y+80);g.lineTo(x-80*side,y+19);
    g.lineTo(x-16*side,y+19);g.quadraticCurveTo(x-13*side,y+crown,x-7*side,y+crown);
    g.lineTo(x+75*side,y+crown);g.lineTo(x+75*side,y+80);g.closePath();g.clip();
    suit.upper(arm,sign,true);g.restore()
   }else suit.upper(arm,sign,u<0)
  });
  layer(v,'fore'+suffix,()=>suit.fore(arm,sign,v<0));
  layer(wrist,'hand'+suffix,()=>suit.glove(arm,info.held,wrist<0,info.turn,{pose:info.gesture,side}));
  if(!object)continue;
  if(object.kite){
   const kite=object.kite,front=kite.n[2]>0;
   layer(front?max(depth(object.center),u,v,wrist)+.6:min(depth(object.center),v,wrist)-.6,'board',()=>part(g,look,p,object));
   if(!front)layer(v+.2,'strap',()=>Kite.strap(g,kite));
  }else layer(wrist-.1,object.tool.passive?'other':'primary',()=>part(g,look,p,object))
 }
 return entries.sort((a,b)=>a.z-b.z)
}
function occupied(data,w,h){
 let left=w,top=h,right=-1,bottom=-1;
 for(let j=0;j<h;j++){
  const begin=j*w*4+3;
  let l=0,r=w-1;
  while(l<w&&data[begin+4*l]<12)l++;
  if(l===w)continue;
  while(r>l&&data[begin+4*r]<12)r--;
  left=min(left,l);top=min(top,j);right=max(right,r);bottom=j
 }
 if(right<left||bottom<top)throw Error('Empty gait plate');
 return [max(0,left-2),max(0,top-2),min(w,right+3),min(h,bottom+3)]
}
const plate=scratch(512,512),brush=plate.getContext('2d',{willReadFrequently:true});
function card(look,p,raw,armed,sheets){
 let c=raw.canvas,box=raw.bounds.slice(),z=1/contactZ,x=raw.ox,y=raw.oy;
 if(armed||p.objects.length){
  const bounds=boundsFor(p,raw,look,armed);
  c=plate;z=1.48;
  x=ceil((8-bounds[0])*z);y=ceil((8-bounds[1])*z);
  const W=ceil((bounds[2]+8)*z)+x,H=ceil((bounds[3]+8)*z)+y;
  if(c.width<W)c.width=ceil(W/64)*64;
  if(c.height<H)c.height=ceil(H/64)*64;
  const g=brush;
  g.resetTransform();g.clearRect(0,0,c.width,c.height);
  g.setTransform(z,0,0,z,x,y);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  if(armed)ready(g,look,p,raw,bounds,sheets);else loose(g,look,p,raw);
  box=occupied(g.getImageData(0,0,W,H).data,W,H);
  if(box[0]===0||box[1]===0||box[2]===W||box[3]===H)throw Error('Gait plate exceeds measured bounds '+look.item+' '+p.d+' '+p.i)
 }
 const [l,t,r,b]=box;
 return {im:c,region:[l,t,r-l,b-t],frame:[(l-x)/z,(t-y)/z,(r-x)/z,(b-y)/z],p}
}
function guides(g,p){
 const marker=(xy,color)=>{
  g.strokeStyle=color;g.lineWidth=1.3;g.beginPath();g.arc(xy[0],xy[1],3.5,0,2*PI);g.stroke()
 };
 for(const leg of p.legs)marker(leg.foot,leg.lift<2?'#07958d':'#bc7321');
 for(const arm of [p.right,p.left].filter(Boolean)){
  g.lineWidth=1.25;g.strokeStyle=arm===p.right?'#db572b':'#045cc4';
  g.beginPath();for(const xy of arm)g.lineTo(xy[0],xy[1]);g.stroke();
  for(const xy of arm)marker(xy,g.strokeStyle)
 }
 marker(p.belt,'#6754c5')
}
function render(g,panel,i,opt={}){
 const entry=panel.row[i];
 if(!entry)throw Error('Unknown gait key');
 const {im,p,frame:[l,t,r,b]}=entry;
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(opt.shadow)shade(g,p);
 g.drawImage(im,...entry.region,l,t,r-l,b-t);
 if(opt.guides)guides(g,p);
 g.restore()
}
// Pin the actual wardrobe bundle before another request can evict it.
// Only the synchronous paint pass holds that bundle, never the atlas.
let pending=Promise.resolve();
function outfit(look){
 const hot=Wardrobe.sheets(look);
 if(hot)return hot;
 const task=pending.then(async()=>{
  if(!Wardrobe.sheets(look))await Wardrobe.load(look);
  const sheets=Wardrobe.sheets(look);
  if(!sheets)throw Error('Missing travel wardrobe');
  return sheets
 });
 pending=task.then(()=>{},()=>{});
 return task
}
async function prepare(pref,activity,d,drawn=false){
 if(typeof drawn!=='boolean')throw Error('Expected a boolean carry state');
 const look={...Compass.defaults,...pref};
 look.item=look.item||'none';look.off=look.off||'none';
 valid(look,activity,d);
 const equipped=!free(look.item)||!free(look.off);
 const armed=!!drawn&&equipped;
 const [base,sheets]=await Promise.all([GaitEngine.prepare(look,activity,d,armed),armed?outfit(look):null,Kite.init(),Armory.init()]);
 // Compose and transfer the current stride key before fitting the next one.
 const row=new Array(base.n),clock=schedule(activity);
 function fit(i){
  const raw=GaitEngine.cell(base,i);
  const p=frame({...base,drawn:armed},raw,i);
  p.objects=armed?guard(look,p):backRig(look,p);
  return row[i]=card(look,p,raw,armed,sheets)
 }
 return {kind:'gait',look,activity,d,drawn:!!drawn,clock,row,fit}
}
function points(panel,i){
 const {p}=panel.row[i];
 const xy=v=>v?v.slice(0,2):null;
 const pair=arm=>arm?arm.map(xy):null;
 const feet=p.legs.slice().sort((a,b)=>a.n-b.n);
 const data={head:xy(p.head),neck:xy(p.neck),belt:xy(p.belt),
  feet:feet.map(l=>xy(l.foot)),ground:feet.map(l=>[l.foot[0],l.foot[1]+l.lift]),flight:p.flight,
  shoulder:[p.f.r,p.f.l].map(a=>xy(p.point(a.shoulder))),
  palms:p.palms??[xy(p.right?.[2]),xy(p.left?.[2])],
  right:pair(p.right),left:pair(p.left),shield:null,weapon:null,secondary:null};
 for(const {tool,kite,hand,support} of p.objects){
  if(kite)data.shield={key:kite.key,hand:hand||null,grip:xy(kite.grip),base:xy(kite.base),stowed:!!kite.stow};
  if(tool){
   const {grip,tip,butt,edge,support:point}=Armory.inspect(panel.look,tool);
   const bend=sheaths[tool.key]?.[2]||0;
   const gear={key:tool.key,hand:hand||null,grip:xy(p.point(grip)),
    tip:xy(p.point(add(tip,edge,-bend))),butt:xy(p.point(butt)),stowed:!!tool.stowed};
   if(support){gear.support=xy(p.point(point));gear.supportHand=support}
   data[tool.passive?'secondary':'weapon']=gear
  }
 }
 return data
}
// A carry layer can sit behind or in front of the same walking master.
// Its time, mirroring and shoulder roll follow the W26 body.
function rack(look,d,mode){
 const activity=mode==='run'?'run':'walk',n=activity==='run'?14:12;
 const row=Array.from({length:mode==='hold'?1:n},(_,i)=>{
  const phase=(i+(d>4?n/2:0))%n;
  const p=frame({d,n,look,activity,drawn:false},{phase,rack:true},i);
  p.objects=backRig(look,p);
  return {p}
 });
 let span=null;
 for(const {p} of row){
  const [x,y]=p.belt;
  span=Compass.merge(span,[x-23,y-52,x+23,y+13]);
  for(const {tool,kite} of p.objects){
   span=Compass.merge(span,kite?Kite.bounds(kite):Armory.bounds(look,tool,p.point))
  }
 }
 return {kind:'rack',look,d,row,clock:schedule(activity),span}
}
function paintRack(g,panel,i,offset){
 const {look,row,d}=panel,p=row[i].p;
 const rank=a=>a.kite?2:a.tool.passive?0:1;
 const far=d>=2&&d<=6;
 g.save();
 if(offset)g.translate(offset[0]-p.belt[0],offset[1]-p.belt[1]);
 if(p.objects.length)straps(g,p);
 for(const obj of p.objects.slice().sort((a,b)=>(far?-1:1)*(rank(a)-rank(b))))part(g,look,p,obj);
 g.restore()
}
return {prepare,render,points,rack,paintRack,stats:GaitEngine.stats,brushes:[()=>brush,()=>GaitEngine.clothSurface.getContext('2d',{willReadFrequently:true})]};

})();

;


// A single mantle, fastened to the pose at the shoulders. The W26 walk
// and run folds and W30 rear cloth provide uninterrupted fabric only.
// Never borrow a glove, leg or shoulder from the donor character.
const Drape=(()=>{
 const blank=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const panels=new Map(),width=116;
 let sheet=null,fileId='',fabric='',folds=[],surface=null;
 function crop(im,cloak,sex,mode){
  const red=cloak==='royal'||cloak==='mark',walk=mode==='walk',n=walk?12:14;
  const top=sex==='w'?127:108;
  const h=(red?(walk?169:155):(walk?188:170))-top;
  const c=blank(width*n,h),g=c.getContext('2d',{willReadFrequently:true});
  for(let j=0;j<n;j++)
   g.drawImage(im,j%(n/2)*224+28,(6+Math.floor(j/(n/2)))*272+top,width,h,j*width,0,width,h);
  return c
 }
 async function prepare(look,mode){
  const {cloak,sex}=look;
  if(!cloak)return;
  const name=cloak==='mark'||cloak==='royal'?cloak:'cape';
  const asset=mode==='attack'?cloak+'-turn':name+'-'+sex+(mode==='walk'?1:2);
  const file='folio/cloth/'+asset+'.webp';
  if(fileId!==file){
   let next;
   if(mode==='attack'){
    // The transformed attack uses the original texture and interpolation.
    next=await bitmap(file);
    for(const page of panels.values())page.width=0;
    panels.clear()
   }else{
    next=panels.get(file);
    if(!next){
     const im=await bitmap(file);
     try{next=crop(im,cloak,sex,mode)}finally{im.close?.()}
    }
    // Keep the walk and run crops across changes of pace.
    panels.delete(file);panels.set(file,next);
    if(panels.size>2){
     const [old,page]=panels.entries().next().value;
     panels.delete(old);page.width=0
    }
   }
   sheet?.close?.();sheet=next;fileId=file;folds=[]
  }
  if(fabric!==cloak){fabric=cloak;folds=[]}
 }
 // There is a single broad panel on the back three-quarter view. Resample
 // its interior once per key and keep at most one cycle in the local cache.
 function fold(look,p){
  const n=p.run?14:12,j=(p.i+(p.d>4?n/2:0))%n;
  if(folds[j])return folds[j];
  const red=look.cloak==='royal'||look.cloak==='mark';
  const h=sheet.height,w=56,swatch=blank(w,h),ctx=swatch.getContext('2d',{willReadFrequently:true});
  const data=sheet.getContext('2d').getImageData(j*width,0,width,h).data;
  const sample=ctx.createImageData(w,h),dst=sample.data;
  // Keep the broadest run in each row. Bridge up to three highlight
  // pixels and average the limits over adjacent rows before sampling.
  const l=new Int16Array(h),r=new Int16Array(h);
  for(let y=0;y<h;y++){
   let start=0,end=-9;
   for(let x=0;x<width;x++){
    const i=(y*width+x)*4,R=data[i],G=data[i+1],B=data[i+2];
    if(data[i+3]<240||!(red?R>G*1.62&&G-B<13&&G<84:B>G+8&&R>G+2))continue;
    if(x-end>4)start=x;
    end=x;
    if(x-start>r[y]-l[y]){l[y]=start;r[y]=x}
   }
  }
  for(let y=0;y<h;y++){
   let left=0,right=0,rows=0;
   for(let t=Math.max(0,y-5);t<=Math.min(h-1,y+5);t++){
    if(r[t]-l[t]<8)continue;
    left+=l[t];right+=r[t];rows++
   }
   if(!rows)throw Error('Missing mantle folds');
   left/=rows;right/=rows;
   const margin=2+(right-left)*.065;
   for(let x=0;x<w;x++){
    const col=Math.round(left+margin+(right-left-2*margin)*x/(w-1));
    const i=(y*width+col)*4,k=(y*w+x)*4;
    dst[k]=data[i];dst[k+1]=data[i+1];dst[k+2]=data[i+2];dst[k+3]=255
   }
  }
  if(!red)GaitEngine.finish(sample,w,h,{key:look.cloak},3);
  ctx.putImageData(sample,0,0);
  return folds[j]=swatch
 }
 function cloth(g,look,d,x,y,u,v,wave,lift,tile){
  const f=look.sex==='w',mark=look.cloak==='mark',royal=look.cloak==='royal';
  const top=mark?(f?147:124):royal?(f?145:138):(f?148:109);
  const end=mark?327:royal?(f?309:305):323;
  // Orient the panel in shoulder space. Project its hem back with the turn.
  const side=Math.abs(Math.sin(d*Math.PI/4)),face=Math.abs(Math.cos(d*Math.PI/4));
  const n=(f?20:23)-12*side*side,b=(f?37:41)-22*side*side;
  const h=v-y,k=d>4?-1:1,tilt=lift*side,wind=tile?side*9:side*4;
  g.save();
  g.translate(x,y);g.transform(k,tilt,(u-x)/h,1,0,0);
  g.beginPath();
  const collar=tilt*n+2;
  g.moveTo(-n,collar+tilt*n+4);
  g.quadraticCurveTo(-n,collar+tilt*n-2,-n+5,collar+tilt*(n-5));
  g.quadraticCurveTo(0,collar+9*face,n-5,collar-tilt*(n-5));
  g.quadraticCurveTo(n,collar-tilt*n-2,n,collar-tilt*n+4);
  g.bezierCurveTo(n+6+wave,h*.29,b*.72-wave,h*.61,b,h-10);
  g.bezierCurveTo(b*1.02,h-2,b*.57,h-8,b*.36,h-3);
  g.bezierCurveTo(b*.05,h+4,-b*.17,h-10,-b*.46,h-3);
  g.quadraticCurveTo(-b*.83,h+1,-b,h-7);
  g.bezierCurveTo(-b-4-wave,h*.75,-n+wave+wind,h*.43,-n,collar+tilt*n+4);
  g.closePath();
  g.clip();
  if(tile){
   g.drawImage(tile,-b-5,-2,b*2+10,h+4);
   if(mark){g.fillStyle='rgba(39,9,13,.18)';g.fill()}
  }else{
   const w=royal?(f?80:94):f?105:120;
   g.drawImage(sheet,1187-w/2,top+(f?384:0),w,end-top,-b-5,-2,b*2+10,h+4)
  }
  g.strokeStyle='rgba(33,20,20,.6)';g.lineWidth=2.3;g.stroke();
  if(tile&&(royal||mark)){
   g.beginPath();g.moveTo(b+1,h-16);
   g.bezierCurveTo(b*.99,h-8,b*.57,h-14,b*.36,h-9);
   g.bezierCurveTo(b*.05,h-2,-b*.17,h-16,-b*.46,h-9);
   g.quadraticCurveTo(-b*.83,h-5,-b-3,h-13);
   g.strokeStyle=royal?'#97572f':'#26191a';g.lineWidth=royal?6:4;g.stroke();
   g.strokeStyle=royal?'#e7b662':'#9e3024';g.lineWidth=1.5;g.stroke()
  }
  g.restore()
 }
 function gait(look,p,raw){
  // Interleave consumes this surface synchronously, before the next key.
  const {canvas,ox,oy}=raw;
  if(!surface||surface.width!==canvas.width||surface.height!==canvas.height)
   surface=blank(canvas.width,canvas.height);
  const g=surface.getContext('2d'),a=p.d*Math.PI/4,s=Math.sin(a),c=Math.cos(a);
  g.resetTransform();g.clearRect(0,0,surface.width,surface.height);
  const w=Math.sin(p.phase-.7),r=Math.sin(2*p.phase-1.2);
  const x=p.neck[0]-2*s,y=p.neck[1]-3;
  const u=p.belt[0]-s*(p.run?66+6*r:41+4*r)+w*c*9;
  const h=(p.run?91+6*r:111+4*r)+c*(p.run?15:8);
  g.translate(ox,oy);g.scale(1/.947,1/.947);
  cloth(g,look,p.d,x,y,u,y+h,w*11,(p.run?.52:.31)+.14*w,fold(look,p));
  return {canvas:surface,ox,oy}
 }
 function strike(g,q,p,look,draw){
  // Keep low stances clear of the ground, including the lifted rear foot.
  const [hx,hy,,,bx,by]=q.info.track[p.i];
  const s=Math.sin(p.d*Math.PI/4),far=p.d>=2&&p.d<=6;
  const lift=Math.sin(p.i*Math.PI/13);
  const x=hx*.064+bx*.036-s*7,y=hy*.1+13;
  const u=bx*.1-s*(33+9*lift),v=Math.min(by*.1+67,(q.rear[1]+q.lead[1])*.5-25,y+115);
  if(!far)draw(g,q,p,look);
  cloth(g,look,p.d,x,y,u,v,4*lift,.22+.13*lift);
  if(far)draw(g,q,p,look)
 }
 return {prepare,gait,strike}
})();



// Convert a direction into a transferable strip with foot-relative registration.
// The consumer owns only the compact cached strip, never its source textures.
const fieldScale=72/178;
const banks=new Map();
function touch(id,bank){banks.delete(id);banks.set(id,bank)}
async function body(look){
 const route=FieldBank.line(look.technique);
 const folder={base:'Plate72',high:'High72',low:'Low72'}[route];
 const id=folder+'/'+look.sex+'-'+look.action;
 if(banks.has(id)){
  const bank=banks.get(id);touch(id,bank);return bank
 }
 const file='art/characters/field/'+route+'/'+look.sex+'-'+look.action;
 const [image,metadata]=await Promise.all([decodeArt(file+'.webp'),blobAsset(file+'.json')]);
 let bank;
 try{bank=FieldBank.open(image,JSON.parse(await metadata.text()))}catch(e){image.close?.();throw e}
 for(const plate of bank.plates)plate.track=nativeTracks[id][plate.d];
 if(banks.size===2){
  const old=banks.keys().next().value;
  banks.get(old).plates[0].pages[0].close?.();banks.delete(old)
 }
 touch(id,bank);return bank
}
async function getPanel(spec){
 const {mode,d,look}=spec;
 if(!Number.isInteger(d)||d<0||d>7||!['walk','run','attack','hold'].includes(mode)||!look||!['m','w'].includes(look.sex))throw Error('Invalid request');
 if(look.cloth!==undefined&&(typeof look.cloth!=='string'||!/^#[0-9a-f]{6}(?:#[0-9a-f]{6}#[0-9a-f]{6})?$/i.test(look.cloth)))throw Error('Invalid fabric');
 if(spec.special?.named)look.named=spec.special.named;
 if(spec.special?.cloak){
  look.cloak=spec.special.cloak;
  await Drape.prepare(look,mode)
 }
 if(mode!=='attack'&&!spec.drawn){
  await Promise.all([Kite.init(),Armory.init()]);
  return Gait.rack({...Compass.defaults,...look},d,mode)
 }
 if(mode!=='attack')return Gait.prepare({...Compass.defaults,...look},mode,d,spec.drawn);
 const {action,item,technique,off,material}=look;
 const v=Cabinet.sanitize({...Compass.defaults,...look});
 if(look.named)v.named=look.named;
 if(look.cloth)v.cloth=look.cloth;
 if(look.cloak)v.cloak=look.cloak;
 if(!v.power||v.action!==action||v.item!==item||v.off!==off||v.technique!==technique)throw Error('Unsupported equipment');
 const base=await body(v);
 await Promise.all([Kite.init(),Armory.init()]);
 if(!await Tailor.prepare(base.plates[d],v))throw Error('Unsupported fitting '+v.action+' '+v.sex+' '+d);
 const panel=base.bearing(d,item,off,material,technique,v).main;
 if(spec.readyOnly){
  panel.row=panel.row.slice(0,1);
  panel.clock={duration:panel.clock.duration,times:[0]}
 }
 if(spec.special?.stowItem||spec.special?.stowOff){
  panel.extra=Gait.rack({...v,item:spec.special.stowItem||'none',off:spec.special.stowOff||'none'},d,'hold');
  panel.span=Compass.merge(panel.span,panel.extra.span)
 }
 return panel
}
// Resolve thin swords, strings and fingers with premultiplied coverage.
// A few 2D canvas backends use a single tap for large reductions.
function resolveGrid(ctx,w,h,z){
 if(z===1)return ctx.getImageData(0,0,w,h).data;
 const stride=w*z*4,src=ctx.getImageData(0,0,w*z,h*z).data,dst=new Uint8ClampedArray(w*h*4);
 for(let y=0,c=0;y<h;y++)for(let x=0;x<w;x++,c+=4){
   let a=0,r=0,g=0,b=0;
   for(let p=0;p<z;p++)for(let k=(y*z+p)*stride+x*z*4,end=k+4*z;k<end;k+=4){
    const alpha=src[k+3];if(!alpha)continue;
    a+=alpha;r+=src[k]*alpha;g+=src[k+1]*alpha;b+=src[k+2]*alpha
   }
   if(a){dst[c+3]=a/(z*z);dst[c]=r/a;dst[c+1]=g/a;dst[c+2]=b/a}
 }
 return dst
}
function copyGrid(src,stride,x,y,width,height){
 const data=new Uint8ClampedArray(width*height*4);
 for(let j=0;j<height;j++){
   const base=((y+j)*stride+x)*4;
   data.set(src.subarray(base,base+width*4),j*width*4)
 }
 return {data,width,height}
}
let running=0,interrupted=false;
async function checkpoint(){
 if(local)await yieldToPage();
 else if(performance.now()-resumed>11){
  await new Promise(r=>setTimeout(r,0));resumed=performance.now()
 }
 if(interrupted)throw pause
}
const pause=Symbol('yield to actor');
async function raster(panel,id,from,size,first){
 const z=2;
 const render=panel.kind==='rack'?Gait.paintRack:panel.kind==='gait'?Gait.render:StudioArt.render;
 const scale=fieldScale*1.5,frames=[],n=panel.row.length;
 const gait=panel.kind==='gait',rack=panel.kind==='rack';
 const start=gait&&Number.isInteger(first)&&first>=0&&first<n?first:0;
 for(let at=from;at<n;at++){
  await checkpoint();
  const i=(at+start)%n;
  const span=gait?panel.fit(i).frame:panel.span;
  const box=panel.look.cloak?Compass.merge(span,[-110,-211,110,38]):span;
  const ox=20-Math.floor(box[0]*scale),oy=20-Math.floor(box[1]*scale);
  const w=ox+20+Math.ceil(box[2]*scale),h=oy+20+Math.ceil(box[3]*scale);
  if(!(w>0&&h>0&&w<=1024&&h<=1024))throw Error('Bounds');
  const ctx=composite(w*z,h*z);
  ctx.setTransform(scale*z,0,0,scale*z,ox*z,oy*z);
  ctx.imageSmoothingQuality='high';
  const {p,seat,tool}=panel.row[i],far=panel.d>=2&&panel.d<=6;
  const belt=seat&&[seat.info.track[p.i][4]*.1,seat.info.track[p.i][5]*.1];
  if(panel.extra&&far)Gait.paintRack(ctx,panel.extra,0,belt);
  if(rack)render(ctx,panel,i);
  else render(ctx,panel,i,{shadow:false,detail:true,parts:panel.look.action==='fish'?'body':'all',line:false});
  if(panel.extra&&!far)Gait.paintRack(ctx,panel.extra,0,belt);
  const data=resolveGrid(ctx,w,h,z);
  let x0=w,x1=-1,y0=h,y1=-1;
  for(let y=0,p=3;y<h;y++)for(let x=0;x<w;x++,p+=4){
   if(data[p]<3)continue;
   x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
  }
  if(x1<x0||!x0||!y0||x1===w-1||y1===h-1)throw Error('Empty or clipped '+i);
  const r=copyGrid(data,w,x0-1,y0-1,x1-x0+3,y1-y0+3);
  const x=(x0-1-ox)/1.5,y=(y0-1-oy)/1.5;
  const point=a=>a&&[a[0]*fieldScale-x,a[1]*fieldScale-y];
  const poses=gait?Gait.points(panel,i):null;
  const head=point(seat?seat.info.track[p.i].slice(0,2).map(t=>t*.1):p.head);
  const ends=seat&&tool?Armory.inspect(panel.look,tool):null;
  const grip=point(ends?p.point(ends.grip):seat?seat.right:poses?.weapon?.grip||poses?.palms?.[0]);
  const tip=point(ends?p.point(ends.tip):poses?.weapon?.tip);
  const supports=seat?[point(seat.rear),point(seat.lead)]:null;
  const soles=poses&&poses.feet.map(point);
  if(soles&&panel.d>4)soles.reverse();
  const pins={head,grip,tip,supports,soles,left:point(seat?.left),right:point(seat?.right),belt:point(belt||p.belt)};
  const f={w:r.width,h:r.height,x,y,pins,data:r.data.buffer};
  size+=r.data.byteLength+Math.ceil(r.width/1.5)*Math.ceil(r.height/1.5)*4;
  if(!rack)postMessage({id,cell:{index:i,frames:[f],clock:panel.clock,size}},[f.data]);
  else frames.push(f)
 }
 return {frames,size,clock:panel.clock}
}
let pending=Promise.resolve();
self.onmessage=({data:{id,spec,interrupt,from=0,size=0,first=0}})=>{
 if(interrupt!==undefined){
  if(interrupt===running)interrupted=true;
  return
 }
 pending=pending.then(async()=>{
  try{
   running=id;interrupted=false;
   const t=performance.now(),panel=await getPanel(spec),b=performance.now();
   const result=await raster(panel,id,from,size,first);
   result.timing={prepare:b-t,raster:performance.now()-b};
   result.images={bases:banks.size,baseBytes:Array.from(banks.values()).reduce((n,b)=>n+b.bytes,0),gait:Gait.stats(),fits:Tailor.size()};
   postMessage({id,result},result.frames.map(f=>f.data));
   // The rack is already complete. A late interrupt or an optional scratch
   // read must never send a second reply for the completed request.
   running=0;
   if(!local&&!started&&panel.kind==='rack'){
    try{await warmBrushes()}catch{started=true}
   }
  }catch(e){
   if(e===pause){postMessage({id,paused:true});return}
   postMessage({id,error:String(e.message),stack:String(e.stack).slice(0,1024)})}
 })
};

}
