const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const context = vm.createContext({ ArtData: {}, atob });
vm.runInContext(fs.readFileSync(path.join(process.argv[2], 'src/artpaintedtwo.js'), 'utf8'), context);
const art = context.ArtData.twoBodyMovement;
const records = [];
for (const [outfit, bank] of Object.entries(art.banks)) {
  function add(frames, action) {
    for (const [index, frame] of Object.entries(frames)) {
      records.push({ ...frame, outfit, sex: Number(index >= 64), key: action + index });
    }
  }
  add(bank, 'move');
  for (const [state, frames] of Object.entries(art.static[outfit])) add(frames, state);
  art.dolls[outfit].forEach((frame, sex) => records.push({ ...frame, outfit, sex, key: 'doll' }));
}
console.log(JSON.stringify(records));
