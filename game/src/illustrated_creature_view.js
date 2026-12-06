/* Painted poses use the simulation's distance and attack clocks. */
const IllustratedCreatureView = (() => {
  const bindings = Object.freeze({'weir-hydra':'boss3','iron-mantis':'b506'});
  const directions = ['f','dl','l','ul','b','ur','s','dr'];

  function identity(actor) {
    if (actor.kind === 'boss') return 'boss' + actor.r;
    return actor.inst?.art || actor.inst?.lk || actor.inst?.tpl || actor.sprite || actor.tpl;
  }

  function artFor(actor, species) {
    const id = identity(actor);
    const specific = actor.species;
    if (specific && IllustratedCreatureArt[specific]) return IllustratedCreatureArt[specific];
    const base = species[id]?.art || id;
    return IllustratedCreatureArt[base] || null;
  }

  function action(entry, moving, distance, combat) {
    if (combat?.windup > 0 && entry.attack) {
      const time = combat.windupTotal || combat.profile?.windup || combat.windup;
      const progress = 1 - combat.windup/time;
      return ['attack',Math.min(entry.release-1,Math.floor(Math.max(0,progress)*entry.release))];
    }
    if (combat?.striking > 0 && combat.artReleased !== false && entry.attack) {
      const progress = Math.max(0,1-combat.striking/.34);
      const count = entry.attack.columns-entry.release;
      return ['attack',entry.release+Math.min(count-1,Math.floor(progress*count))];
    }
    if (!moving) return ['walk',0];
    const progress = Math.max(0,distance)%entry.stride/entry.stride;
    return ['walk',Math.min(entry.walk.columns-1,Math.floor(progress*entry.walk.columns))];
  }

  function sample(entry, facing, moving, distance, combat, tick) {
    const direction = directions[facing];
    const [kind,index] = action(entry,moving,distance,combat);
    const page = entry[kind];
    if (kind === 'walk' && !entry.walk.bearings.includes(direction)) return null;
    const image = NativeCreatureView.frame(page,direction,index,tick);
    return image || (kind==='attack' ? NativeCreatureView.frame(entry.walk,direction,0,tick) : null);
  }

  function binding(actor) {
    return ['mon','keeper','guard'].includes(actor.kind) ? bindings[actor.species] : undefined;
  }

  function variantScale(actor, species, entry) {
    if (actor.species === 'seal7-0') return 1/1.03;
    if (actor.species === 'bookworm') return .74;
    const rated = species[identity(actor)];
    return rated?.rating && entry.baseScale && !IllustratedCreatureArt[identity(actor)]
      ? rated.scale/entry.baseScale : 1;
  }

  const variantFrames = new Map([['deep7',new WeakMap()],['bookworm',new WeakMap()]]);
  function coat(actor, image) {
    const frames = variantFrames.get(actor.species);
    if (!frames) return image;
    const winter = actor.species === 'deep7';
    const previous = frames.get(image);
    if (previous) return previous;
    const canvas = Object.assign(document.createElement('canvas'),{
      width:image.width,height:image.height,hr:image.hr,originX:image.originX,originY:image.originY});
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image,0,0);
    const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
    const pixels=frame.data;
    for(let i=0;i<pixels.length;i+=4){
      if(!pixels[i+3])continue;
      const grey=.213*pixels[i]+.715*pixels[i+1]+.072*pixels[i+2];
      if(grey<39)continue;
      const light=Math.min(238,grey*(winter?1.24:1.12)+(winter?36:30));
      pixels[i]=light*(winter?.96:1.13);
      pixels[i+1]=light*(winter?.99:.99);
      pixels[i+2]=light*(winter?1.02:.72);
    }
    ctx.putImageData(frame,0,0);
    frames.set(image,canvas);
    return canvas;
  }

  return {action,artFor,binding,coat,directions,identity,sample,variantScale};
})();
