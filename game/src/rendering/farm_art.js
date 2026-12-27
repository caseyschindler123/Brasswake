/* Painted world plants, with stable species keys and rooted growth cels. */
const FarmArt = (() => {
  const {file,size,anchor,crops,wild}=FarmPlantAtlas;
  const cache=new Map();
  let sheet;
  async function preload(load) {
    const entry=load(file);
    if(!await entry.p)return false;
    sheet=entry.im;
    return true;
  }
  const stage = crop => Math.min(3,Math.floor(crop.elapsed/(Farm.crops[crop.id].time*Farm.minute)*3));
  function render(id,stage=3) {
    const crop=crops[id];
    const cell=crop?.[stage]??wild[id];
    if(!cell||!sheet)return null;
    const key=cell.join(',');
    if(cache.has(key))return cache.get(key);
    const image=document.createElement('canvas');
    image.width=image.height=size;
    image.sm=true;
    image.getContext('2d').drawImage(sheet,...cell,size,size,0,0,size,size);
    cache.set(key,image);
    return image;
  }
  return {anchor,preload,render,stage};
})();
