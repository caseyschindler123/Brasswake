// Offline projection of reviewed equipment paint and thickness into eight sprite views.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const [source, work] = process.argv.slice(2);
const painter = vm.runInNewContext(fs.readFileSync(path.join(source,'directional/engine.js'),'utf8')+'\nDirectional');
const kit = path.join(source,'directional/kit');
const entries = JSON.parse(fs.readFileSync(path.join(kit,'catalog.json')));
const size = 800, anchor = size / 2;
const colors = new Uint32Array(size * size), depths = new Float32Array(size * size);
for (const item of entries) {
  const [width,height] = item.artSize;
  const pixels = key => ({width,height,data:Uint8ClampedArray.from(fs.readFileSync(path.join(work,key+'.rgba')))});
  const shield = item.fit === 'shield';
  const depth = Int8Array.from(fs.readFileSync(path.join(kit,item.key+'.depth')));
  const mesh = painter.mesh(item,pixels(item.key),shield?pixels(item.key+'-inner'):null,depth);
  for (let heading=0; heading<8; heading++) {
    const yaw = heading*Math.PI/4+(shield?-.57:.23);
    const u=[Math.cos(yaw),0,Math.sin(yaw)],v=[0,-1,0],n=[-Math.sin(yaw),0,Math.cos(yaw)];
    colors.fill(0); depths.fill(-Infinity);
    const basis={u,v,n,grip:item.grip,p:[anchor/2,anchor/2,0]};
    // Use 2x registration, with a shared pixel at the palm for every heading.
    // Bowstrings remain drawn; the game has a separate animated draw-string on release.
    painter.project({...item,tips:null},mesh,basis,1,depths,colors,size);
    fs.writeFileSync(path.join(work,item.key+'-'+heading+'.rgba'),Buffer.from(colors.buffer));
  }
}
