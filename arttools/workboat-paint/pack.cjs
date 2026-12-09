const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {projectBoat}=require('./bearings.cjs');
const root=path.resolve(__dirname,'../..');
const {chromium}=require(require.resolve('playwright',{paths:[path.join(root,'game'),root]}));
const arg=name=>process.argv.find(value=>value.startsWith('--'+name+'='))?.slice(name.length+3);
const riverProof=process.argv.includes('--riverboat');
const output=arg('output')||path.join(root,'game/art/workboats');
const headings=arg('headings')?.split(',').map(Number)||[0,1,2,3,4,5,6,7];
if(headings.some(heading=>!Number.isInteger(heading)||heading<0||heading>7))throw Error('Choose headings 0 through 7.');
let timber;
async function nativeTimber(page) {
 const file=path.join(root,'game/art/world/harbor.webp');
 const bytes=fs.existsSync(file)?fs.readFileSync(file):
   execFileSync('git',['show','HEAD:game/art/world/harbor.webp'],{cwd:root});
 const url='data:image/webp;base64,'+bytes.toString('base64');
 return page.evaluate(async src=>{
   const image=new Image();image.src=src;await image.decode();
   const tile=document.createElement('canvas');tile.width=234;tile.height=213;
   tile.getContext('2d').drawImage(image,2,240,234,213,0,0,234,213);
   return tile.toDataURL('image/png');
 },url);
}
const bowl='M11 68 C18 54 39 42 63 32 C77 26 91 21 99 23 C103 27 98 36 91 44 C74 63 51 78 31 84 C22 86 15 82 11 78Z';
const inside='M14 68 C26 53 50 41 66 33 C79 27 90 24 96 24 C97 30 89 38 82 44 C65 60 43 74 30 78 C23 81 17 77 14 74Z';
const skin='M11 68 C16 74 24 77 32 75 C49 70 70 57 86 43 C93 37 97 30 99 23 C103 27 98 36 91 44 C74 63 51 78 31 84 C22 86 15 82 11 78Z';
const lap='M11 73 C17 79 24 81 32 79 C53 73 73 60 88 46 C94 40 98 34 99 27 C100 32 95 40 91 44 C74 63 51 78 31 84 C22 86 15 82 11 78Z';
const lugger={
  key:'fishing-lugger',w:116,h:100,
  rim:skin, lip:'M11 68 C16 74 24 77 32 75 C49 70 70 57 86 43 C93 37 97 30 99 23',
  outer:bowl,
  inside,
  deck:'M20 70 C39 55 63 43 80 35 C86 33 92 29 95 26 C89 40 63 61 46 69 C36 75 25 80 20 74Z',
  lap,
  painting:
  '<path fill="#5a3c29" d="M16 69 C29 58 48 46 66 38 C81 30 88 28 96 25 C88 34 79 40 69 47 C48 61 28 72 19 74Z"/>'+
  '<path fill="#9a744c" opacity=".56" d="M17 67 C27 56 50 44 68 35 C79 31 86 28 93 26 C71 37 44 52 23 67Z"/>'+
  '<g fill="none" stroke-linecap="round"><path stroke="#58432e" stroke-width=".67" d="M22 73 C44 62 61 49 87 34 M26 75 C48 66 68 53 87 38 M31 75 C52 66 72 54 85 43 M19 69 C30 60 47 49 60 43 M71 37 C79 32 86 30 91 28"/>'+
  '<path stroke="#bb9769" stroke-width=".51" d="M24 72 C42 62 67 47 89 33 M28 74 C50 64 70 51 88 37 M33 74 C52 65 67 55 82 45 M19 67 C29 57 48 46 58 42"/>'+
  '<path stroke="#725334" stroke-width=".45" d="M29 63 Q32 62 35 59 T46 52 M31 70 Q36 69 42 64 M45 66 Q50 62 53 61 M50 55 Q58 48 68 43 M71 39 Q74 36 78 35"/></g>'+
  '<path fill="#57402a" d="M29 57 Q33 54 37 52 L49 63 Q47 67 42 68 L39 66Z M73 35 Q78 32 82 32 L89 39 Q86 44 81 45 L78 42Z"/>'+
  '<path fill="url(#seat)" d="M28 56 Q33 52 37 52 L49 62 Q47 66 42 67Z M72 34 Q77 31 82 31 L89 38 Q85 43 80 44Z"/>'+
  '<path fill="none" stroke="#ccb080" stroke-width=".75" d="M31 55 Q35 54 37 54 L46 62 M75 34 L82 33 L86 38"/>'+
  '<path fill="#513d2a" d="M53 47 Q59 42 65 42 L73 49 Q71 53 63 55L60 53Z"/><path fill="url(#seat)" d="M52 47 Q58 42 65 41 L73 48 Q68 53 62 54Z"/>'+
  '<path fill="none" stroke="#755334" stroke-width="1.15" d="M55 47 Q61 46 65 43 M59 50 Q63 49 68 46 M64 53 Q67 51 71 49"/>'+
  '<path fill="none" stroke="#4e3927" stroke-width="1.45" d="M22 72 Q43 59 63 47"/><path fill="none" stroke="#b18955" stroke-width=".78" d="M22 71 Q43 58 63 46"/>'+
  '<path fill="#a68455" d="M19 72 Q17 73 19 74 C21 75 25 71 29 68 L27 67Z"/>'+
  '<path fill="none" stroke="#3e2b20" stroke-width="2.36" stroke-linecap="round" d="M64 52 Q65 38 65 21 Q64 15 66 11"/>'+
  '<path fill="none" stroke="#b68b58" stroke-width="1.4" stroke-linecap="round" d="M64.5 51 Q65.6 31 65.7 18 L66.3 11.2"/>'+
  '<path fill="none" stroke="#dbaf76" stroke-width=".42" d="M65 47 Q66 28 66.2 15"/>'+
  '<path fill="none" stroke="#755637" stroke-width=".52" d="M66 13 C57 30 46 47 29 58 M66 14 Q81 30 92 31"/>'+
  '<path fill="none" stroke="#4f3e2b" stroke-width="1.9" stroke-linecap="round" d="M54 32 Q64 26 80 15"/>'+
  '<path fill="url(#cloth)" d="M53 34 Q58 30 61 27 Q68 23 76 17 L80 15 L78 20 Q72 24 68 27 C63 32 59 33 54 36Z"/>'+
  '<path fill="none" stroke="#946f4d" stroke-width=".67" d="M57 33 Q62 29 67 27 L76 20 M62 30 L66 27 M68 27 L73 22"/>'+
  '<path fill="none" stroke="#b5956d" stroke-width=".75" d="M62 51 Q61 49 65 49 Q68 50 66 53 M95 25 Q96 26 94 27"/>',
  side:'M12 74 Q20 82 33 78 C51 72 74 58 92 42 M14 78 Q22 84 32 81 C53 76 75 61 92 44 M34 74 Q47 69 60 60 M73 55 Q84 47 88 42'
};
const trawler={
  key:'offshore-boat',w:174,h:130,
  outer:'M15 89 C28 71 56 57 84 46 C112 35 132 30 146 34 C151 36 148 42 143 49 C126 73 104 92 75 105 C59 113 44 116 33 116 C23 115 16 109 15 103Z',
  inside:'M19 89 C37 72 60 60 86 50 C110 40 132 34 144 36 C146 38 141 45 135 51 C116 73 95 90 71 101 C57 108 43 111 34 110 C27 110 21 106 19 102Z',
  deck:'M24 92 C46 76 68 66 93 56 C111 49 131 41 142 37 C136 48 120 63 106 75 C84 92 59 107 39 108 C29 108 24 103 24 99Z',
  rim:'M15 89 C20 99 30 104 42 102 C60 100 86 86 108 69 C126 56 136 44 146 34 C151 36 148 42 143 49 C126 73 104 92 75 105 C59 113 44 116 33 116 C23 115 16 109 15 103Z',
  lip:'M15 89 C20 99 30 104 42 102 C60 100 86 86 108 69 C126 56 136 44 146 34',
  lap:'M15 96 C22 105 32 109 43 106 C63 103 87 91 109 74 C128 59 139 47 147 38 C148 42 144 48 141 51 C122 75 103 93 75 105 C59 113 44 116 33 116 C23 115 16 109 15 103Z',
  painting:
  '<path fill="#5d4834" d="M19 88 C36 74 58 61 86 50 C109 41 132 35 143 36 C131 48 120 54 102 64 C68 81 44 99 24 103Z"/>'+
  '<path fill="#9d7851" opacity=".66" d="M22 88 C48 70 74 59 96 50 C114 43 133 37 140 37 C130 43 108 51 89 59 C64 69 43 82 26 92Z"/>'+
  '<path fill="none" stroke="#6f5034" stroke-width=".60" d="M29 98 C52 84 77 71 112 55 M32 102 C62 88 88 72 125 52 M37 104 C63 93 104 69 129 51 M46 104 C70 92 95 78 123 60 M28 91 C47 79 69 67 85 62 M95 58 Q114 50 127 43"/>'+
  '<path fill="none" stroke="#c09d75" stroke-width=".48" d="M29 97 C49 85 70 72 108 56 M34 102 C62 87 86 73 123 53 M37 103 C65 91 97 72 130 52 M48 103 C68 94 96 76 120 60"/>'+
  '<path fill="#533d2a" d="M30 88 Q38 81 49 78 L60 87 Q55 95 42 97 Q34 95 30 92Z"/>'+
  '<path fill="url(#seat)" d="M30 87 Q38 80 49 77 L60 86 Q51 94 42 95Z"/>'+
  '<path fill="none" stroke="#c29b71" stroke-width=".68" d="M33 87 Q41 84 49 79 M36 89 Q47 84 52 81 M40 91 Q48 87 55 83 M43 94 Q51 90 58 85"/>'+
  '<path fill="#503a27" d="M58 77 Q68 69 80 66 L90 74 Q90 81 80 85 L71 87 Q63 83 58 81Z M72 87 Q81 78 97 72 L105 75 Q98 87 83 93 L76 92Z"/>'+
  '<path fill="url(#seat)" d="M57 76 Q68 68 80 65 L91 73 Q86 81 71 85Z M71 86 Q83 77 97 70 L105 74 Q98 85 83 91Z"/>'+
  '<path fill="none" stroke="#614429" stroke-width=".9" d="M62 76 Q70 73 82 67 M64 78 Q74 74 84 69 M67 81 Q79 77 87 71 M75 86 Q85 81 100 73 M78 89 Q88 84 103 74"/>'+
  '<path fill="none" stroke="#d0ab78" stroke-width=".58" d="M60 76 Q73 72 81 66 M64 81 Q73 77 86 70 M75 86 Q88 80 98 72"/>'+
  '<path fill="none" stroke="#70563b" stroke-width="1.2" d="M106 67 Q109 52 109 33"/>'+
  '<path fill="none" stroke="#c49a68" stroke-width=".66" d="M106.5 65 Q109 51 109.4 33"/>'+
  '<path fill="none" stroke="#9b8258" stroke-width=".45" d="M109 35 Q88 53 68 74 M109 35 Q129 40 137 43"/>'+
  '<path fill="#4f4839" d="M91 65 Q91 57 93 52 Q99 48 108 46 L120 50 Q121 55 121 60 Q110 67 101 70 Q96 68 91 65Z"/>'+
  '<path fill="#827757" d="M91 59 Q92 54 94 52 Q100 48 108 47 L120 51 Q110 57 101 61 Q94 61 91 59Z"/>'+
  '<path fill="#302f25" d="M94 60 Q97 61 101 61 L101 67 Q97 67 94 65Z M104 60 Q110 57 118 54 L117 59 Q111 64 104 65Z"/>'+
  '<path fill="#64716a" d="M95 61 Q98 62 100 62 L100 64 L95 64Z M105 60 Q111 58 115 55 L115 58 Q108 62 105 62Z"/>'+
  '<path fill="url(#roof)" d="M89 55 Q90 52 93 51 C100 46 104 43 110 44 Q119 47 122 50 Q121 53 116 54 C110 57 105 61 102 62 C96 60 91 58 89 55Z"/>'+
  '<path fill="none" stroke="#af9b72" stroke-width=".65" d="M90 55 Q97 56 102 59 C110 55 117 51 120 50 M94 52 Q101 49 106 46 M97 55 Q105 50 111 47 M100 57 Q110 52 114 49"/>'+
  '<path fill="none" stroke="#62503a" stroke-width="1.9" stroke-linecap="round" d="M97 60 Q103 52 108 37 M107 37 Q114 36 123 42"/>'+
  '<path fill="none" stroke="#cfac70" stroke-width=".68" stroke-linecap="round" d="M98 60 Q104 51 108 38 M108 38 Q115 37 122 42"/>'+
  '<path fill="none" stroke="#927551" stroke-width=".53" d="M123 42 Q129 50 125 58 M58 76 Q62 79 65 77 M39 90 C36 89 37 85 42 85 Q47 85 46 89 Q43 93 40 91"/>'+
  '<path fill="none" stroke="#c5a574" stroke-width=".72" d="M39 89 C36 88 37 85 42 85 Q46 86 44 88 Q42 90 40 89"/>'+
  '<path fill="#342a22" d="M124 46 Q131 42 138 40 L137 43 Q131 46 127 48Z"/><path fill="none" stroke="#b38a62" stroke-width=".62" d="M127 46 Q132 44 137 41"/>',
  side:'M16 96 C23 105 33 108 43 105 C66 100 93 86 110 73 C127 59 140 45 146 38 M18 103 C24 109 36 112 46 109 C68 103 95 88 113 74 C128 63 138 49 142 46 M24 103 Q36 109 49 104 M56 102 Q67 98 82 90 M91 84 Q105 74 118 63'
};
const defs='<defs>'+
 '<linearGradient id="wood" x1=".12" y1=".85" x2=".81" y2=".12"><stop stop-color="#664630"/><stop offset=".34" stop-color="#ac845a"/><stop offset=".64" stop-color="#94704c"/><stop offset="1" stop-color="#543c2c"/></linearGradient>'+
 '<linearGradient id="well" x1=".2" y1=".94" x2=".84" y2=".1"><stop stop-color="#543b29"/><stop offset=".43" stop-color="#876444"/><stop offset="1" stop-color="#573e2b"/></linearGradient>'+
 '<linearGradient id="floor" x1=".16" y1=".95" x2=".82" y2=".17"><stop stop-color="#745435"/><stop offset=".56" stop-color="#a58055"/><stop offset="1" stop-color="#795a3c"/></linearGradient>'+
 '<linearGradient id="seat" x1=".21" y1=".13" x2=".7" y2=".95"><stop stop-color="#c59b71"/><stop offset=".47" stop-color="#a77c50"/><stop offset="1" stop-color="#91633c"/></linearGradient>'+
 '<linearGradient id="blue" x1=".3" y1=".94" x2=".6" y2=".24"><stop stop-color="#203c4f"/><stop offset=".41" stop-color="#355971"/><stop offset=".76" stop-color="#4e7686"/><stop offset="1" stop-color="#335264"/></linearGradient>'+
 '<linearGradient id="cloth" x1=".22" y1=".88" x2=".85" y2=".07"><stop stop-color="#8f694a"/><stop offset=".52" stop-color="#cfac76"/><stop offset="1" stop-color="#e1bf87"/></linearGradient>'+
 '<linearGradient id="roof" x1=".2" y1=".85" x2=".8" y2=".16"><stop stop-color="#665d48"/><stop offset=".5" stop-color="#a6956d"/><stop offset="1" stop-color="#8e8268"/></linearGradient></defs>';
function forms(v){
 const head='<svg xmlns="http://www.w3.org/2000/svg" width="'+v.w*4+'" height="'+v.h*4+'" viewBox="0 0 '+v.w+' '+v.h+'">';
 const fill=(d,color)=>'<path d="'+d+'" fill="'+color+'"/>';
 const line=(d,color,width,opacity=1)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" opacity="'+opacity+'"/>';
 const wide=v.key==='offshore-boat';
 const roof=wide?'<path d="M89 55 Q90 52 93 51 C100 46 104 43 110 44 Q119 47 122 50 Q121 53 116 54 C110 57 105 61 102 62 C96 60 91 58 89 55Z"/>':'';
 const seats=[...v.painting.matchAll(/fill="url\(#seat\)" d="([^"]+)"/g)].map(match=>'<path d="'+match[1]+'"/>').join('');
 const edge=wide?
  'M15 89 C20 99 30 104 42 102 C60 100 86 86 108 69 C126 56 136 44 146 34 L145 37 C136 47 126 59 108 72 C86 89 61 103 43 105 C29 106 21 101 15 93Z':
  'M11 68 C16 74 24 77 32 75 C49 70 70 57 86 43 C93 37 97 30 99 23 L99 25 C96 33 93 39 86 45 C69 60 51 72 32 77 C24 79 16 76 11 71Z';
 const farStrip=wide?
   'M15 89 C30 71 56 57 84 46 C112 35 132 30 146 34 C132 35 111 42 87 52 C63 62 35 76 22 92 L20 96Z':
   'M11 68 C18 54 39 42 63 32 C77 26 91 21 99 23 C89 24 77 29 65 35 C46 44 26 55 15 70 L14 74Z';
 const textureDefs='<defs><clipPath id="farMaterial"><path d="'+farStrip+'"/></clipPath>'+
  '<clipPath id="interiorMaterial"><path d="'+v.inside+'"/></clipPath>'+
  '<clipPath id="skinMaterial"><path d="'+v.rim+'"/></clipPath>'+
  '<clipPath id="blueMaterial"><path d="'+v.lap+'"/></clipPath>'+
  '<clipPath id="fittingMaterial">'+seats+roof+'</clipPath>'+
  '<clipPath id="edgeMaterial"><path d="'+edge+'"/></clipPath>'+
  '<filter id="timberContrast" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/>'+
  '<feComponentTransfer><feFuncR type="linear" slope="1.59" intercept="-.11"/><feFuncG type="linear" slope="1.59" intercept="-.11"/>'+
  '<feFuncB type="linear" slope="1.59" intercept="-.11"/></feComponentTransfer></filter>'+
  '<filter id="fittingShadow" x="-30%" y="-65%" width="170%" height="260%"><feGaussianBlur stdDeviation=".85"/></filter>'+
  '<filter id="paintWear" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/>'+
  '<feComponentTransfer><feFuncR type="linear" slope="1.44" intercept=".10"/><feFuncG type="linear" slope="1.44" intercept=".10"/>'+
  '<feFuncB type="linear" slope="1.44" intercept=".10"/></feComponentTransfer></filter></defs>';
 // The original timber plate is a material swatch. Each transfer is one
 // registered sheet under the hand-drawn surface, with no tiled hull fragments.
 function nativeGrain(shape,angle,margin){
   // Fit a single complete source plate to all the control points of the
   // hand-drawn silhouette. The inverse basis keeps the grain longitudinal
   // and avoids exposed rectangular edges where the paint curves.
   const points=shape.match(/[+-]?(?:[0-9]*\.)?[0-9]+/g).map(Number);
   const ux=Math.cos(angle),uy=Math.sin(angle),vx=-uy,vy=ux;
   let minU=Infinity,maxU=-Infinity,minV=Infinity,maxV=-Infinity;
   for(let i=0;i<points.length;i+=2){
     const x=points[i],y=points[i+1],u=ux*x+uy*y,v=vx*x+vy*y;
     minU=Math.min(minU,u);maxU=Math.max(maxU,u);
     minV=Math.min(minV,v);maxV=Math.max(maxV,v);
   }
   minU-=margin;maxU+=margin;minV-=margin;maxV+=margin;
   const a=(maxU-minU)/234,b=(maxV-minV)/213;
   return 'matrix('+[ux*a,uy*a,vx*b,vy*b,ux*minU+vx*minV,uy*minU+vy*minV].map(x=>x.toFixed(5)).join(',')+')';
 }
 const woodMatrix=nativeGrain(v.inside,-.51,1);
 const outerMatrix=nativeGrain(v.rim,-.53,1.2);
 const fittingPaths=[...seats.matchAll(/ d="([^"]+)"/g),...roof.matchAll(/ d="([^"]+)"/g)].map(match=>match[1]);
 const fittingMatrix=nativeGrain(fittingPaths.join(' '),-.48,1);
 const plate=(clip,transform,filter,blend,alpha)=>'<g clip-path="url(#'+clip+')" opacity="'+alpha+'" style="mix-blend-mode:'+blend+
   '"><image href="'+timber+'" width="234" height="213" transform="'+transform+'" filter="url(#'+filter+')"/></g>';
 const wornInterior=plate('interiorMaterial',woodMatrix,'timberContrast','multiply',.48)+
   plate('interiorMaterial',woodMatrix,'paintWear','soft-light',.78);
 const wornSkin=plate('skinMaterial',outerMatrix,'timberContrast','multiply',.47)+
   plate('blueMaterial',outerMatrix,'paintWear','soft-light',.78);
 const wornFittings=plate('fittingMaterial',fittingMatrix,'timberContrast','multiply',.55)+
   plate('fittingMaterial',fittingMatrix,'paintWear','soft-light',.57);
 const wornEdge=plate('edgeMaterial',outerMatrix,'timberContrast','multiply',.86);
 const scuffs=wide?
   'M22 106 Q27 109 30 109 M35 110 Q42 109 44 109 M51 106 L54 105 M64 101 L69 98 M77 95 Q82 92 86 89 M99 80 L104 77 M116 68 L119 65 M133 53 L136 50':
   'M14 78 Q18 80 20 81 M24 83 L29 82 M36 80 L40 79 M46 76 L49 74 M54 71 Q59 68 60 67 M70 61 L75 57 M82 52 L84 50 M90 43 L91 41';
 const shelfShadows='<g clip-path="url(#interiorMaterial)"><g fill="#251b15" opacity=".67" transform="translate(.9,2.05)" filter="url(#fittingShadow)">'+seats+roof+'</g></g>';
 const nearShade='<g clip-path="url(#interiorMaterial)" opacity=".62" filter="url(#fittingShadow)">'+
   line(v.lip,'#312116',4.5,.7)+'</g>';
 const near=fill(v.rim,'url(#wood)')+fill(v.lap,'url(#blue)')+wornSkin+
   line(v.side,'#7ba1ad',.48,.75)+line(scuffs,'#a8b5a6',.43,.62)+
   line(v.lip,'#573922',2.67)+line(v.lip,'#aa7f51',1.24)+wornEdge+line(v.lip,'#d3ae7e',.52,.9);
 return [head+defs+textureDefs+fill(v.outer,'url(#wood)')+fill(v.inside,'url(#well)')+fill(v.deck,'url(#floor)')+
   wornInterior+shelfShadows+line(v.inside,'#ac7e51',.72,.62)+v.painting+wornFittings+plate('farMaterial',woodMatrix,'timberContrast','multiply',.67)+nearShade+near+'</svg>',
   head+fill(v.rim,'white')+line(v.lip,'white',2.67)+'</svg>'];
}

(async()=>{
 const browser=await chromium.launch();
 try{
   const page=await browser.newPage();
   timber=await nativeTimber(page);
   fs.mkdirSync(output,{recursive:true});
   for(const hull of riverProof?[{key:'riverboat'}]:[lugger,trawler])for(const heading of headings){
     // Preserve the two exact paintings from Casey's north-bearing review.
     const sources=heading===4&&!riverProof?forms(hull):projectBoat(hull.key,heading,timber);
     for(let i=0;i<2;i++){
       const filename=hull.key+'-'+heading+(i?'-mask':'');
       const src='data:image/svg+xml;base64,'+Buffer.from(sources[i]).toString('base64');
       const data=await page.evaluate(async ({src,paint})=>{
         const im=new Image();im.src=src;await im.decode();
         const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;
         const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
         if(paint){
           const pixels=g.getImageData(0,0,canvas.width,canvas.height),v=pixels.data;
           for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
             const at=(y*canvas.width+x)*4;
             if(!v[at+3])continue;
             const speckle=(((x+7)*(y+271)^(y+13)*(x*x+304))&15)-7.5;
             const fiber=2.15*Math.sin((y+x*.57)*.81+.83*Math.sin(x*.031));
             const wash=1.8*Math.sin(x*.15+y*.08)+1.4*Math.sin(y*.12-x*.085);
             const fine=.58*speckle+fiber+wash;
             v[at]+=fine;v[at+1]+=fine;v[at+2]+=fine;
           }
           g.putImageData(pixels,0,0);
         }
         return canvas.toDataURL('image/png').split(',')[1];
       },{src,paint:i===0});
       fs.writeFileSync(path.join(output,filename+'.png'),Buffer.from(data,'base64'));
     }
   }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
